import { prisma } from '../config/db.js';
import { generateTailoredDocuments } from './aiService.js';
import { env } from '../config/env.js';
import { autoApplyQueue, notifyQueue } from '../queues/queues.js';

function tokenize(text = '') {
  return new Set(text.toLowerCase().split(/[^a-z0-9+#.]+/).filter(Boolean));
}

function overlapScore(a, b) {
  if (!a.size || !b.size) return 0;
  let common = 0;
  for (const t of a) if (b.has(t)) common += 1;
  return common / Math.max(a.size, b.size);
}

function scoreLocation(userLoc, jobLoc) {
  if (!userLoc || !jobLoc) return 0.5;
  return jobLoc.toLowerCase().includes(userLoc.toLowerCase()) ? 1 : 0;
}

function scoreSalary(desired, salaryText) {
  if (!desired || !salaryText) return 0.5;
  const nums = (salaryText.match(/\d+/g) || []).map(Number);
  if (!nums.length) return 0.5;
  const offered = Math.max(...nums);
  return offered >= desired ? 1 : Math.max(0, offered / desired);
}

export async function matchJobsForUser(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { cvs: { orderBy: { createdAt: 'desc' }, take: 1 } } });
  if (!user?.cvs?.length) return { processed: 0 };

  const cv = user.cvs[0];
  const jobs = await prisma.job.findMany({ take: 300, orderBy: { createdAt: 'desc' } });

  let processed = 0;
  for (const job of jobs) {
    const skillsScore = overlapScore(new Set(cv.skills.map((s) => s.toLowerCase())), tokenize(job.jobDescription));
    const experienceScore = overlapScore(tokenize(cv.experienceSummary || ''), tokenize(job.jobDescription));
    const titleScore = overlapScore(new Set(cv.jobTitles.map((t) => t.toLowerCase())), tokenize(job.jobTitle));
    const locationScore = scoreLocation(user.location, job.location);
    const salaryScore = scoreSalary(user.desiredSalary, job.salary);

    const matchScore =
      skillsScore * 40 +
      experienceScore * 20 +
      titleScore * 20 +
      locationScore * 10 +
      salaryScore * 10;

    const match = await prisma.jobMatch.upsert({
      where: { userId_jobId: { userId, jobId: job.id } },
      create: {
        userId,
        jobId: job.id,
        cvId: cv.id,
        skillsScore: skillsScore * 100,
        experienceScore: experienceScore * 100,
        titleScore: titleScore * 100,
        locationScore: locationScore * 100,
        salaryScore: salaryScore * 100,
        matchScore
      },
      update: {
        cvId: cv.id,
        skillsScore: skillsScore * 100,
        experienceScore: experienceScore * 100,
        titleScore: titleScore * 100,
        locationScore: locationScore * 100,
        salaryScore: salaryScore * 100,
        matchScore
      }
    });

    if (matchScore >= env.autoApplyMinScore) {
      const docs = await generateTailoredDocuments({
        cvText: cv.rawText,
        jobDescription: job.jobDescription,
        userName: user.fullName
      });

      await prisma.jobMatch.update({
        where: { id: match.id },
        data: {
          tailoredResume: docs.tailoredResume,
          coverLetter: docs.coverLetter
        }
      });

      await autoApplyQueue.add('auto-apply-job', { userId, jobId: job.id, cvId: cv.id }, { removeOnComplete: 200, removeOnFail: 200 });
      await notifyQueue.add('notify-high-match', {
        userId,
        message: `High match job found: ${job.jobTitle} at ${job.company} (${Math.round(matchScore)}%)`,
        type: 'HIGH_MATCH_FOUND'
      });
    }

    processed += 1;
  }

  return { processed };
}
