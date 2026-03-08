import { openai } from '../config/openai.js';
import { env } from '../config/env.js';

function fallbackEmbedding(text) {
  const vec = Array.from({ length: 64 }, (_, i) => {
    const ch = text.charCodeAt(i % Math.max(text.length, 1)) || 0;
    return (ch % 97) / 100;
  });
  return vec;
}

function fallbackCvStructure(rawText) {
  const tokens = rawText.split(/\W+/).filter(Boolean).slice(0, 400);
  const uniq = [...new Set(tokens.map((t) => t.toLowerCase()))];
  return {
    skills: uniq.filter((t) => t.length > 2).slice(0, 20),
    experienceSummary: rawText.slice(0, 500),
    educationSummary: rawText.slice(500, 1000),
    jobTitles: uniq.filter((w) => ['engineer', 'developer', 'manager', 'analyst', 'designer'].includes(w)).slice(0, 10)
  };
}

export async function generateEmbedding(text) {
  if (!openai) return fallbackEmbedding(text);

  try {
    const response = await openai.embeddings.create({
      model: env.openAiEmbeddingModel,
      input: text.slice(0, 8000)
    });
    return response.data[0].embedding;
  } catch {
    return fallbackEmbedding(text);
  }
}

export async function extractCvStructure(rawText) {
  if (!openai) return fallbackCvStructure(rawText);

  try {
    const prompt = `Extract structured CV data as JSON with keys: skills(string[]), experienceSummary(string), educationSummary(string), jobTitles(string[]). CV:\n${rawText.slice(0, 12000)}`;

    const completion = await openai.chat.completions.create({
      model: env.openAiChatModel,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }]
    });

    const content = completion.choices[0]?.message?.content || '{}';
    const data = JSON.parse(content);
    return {
      skills: Array.isArray(data.skills) ? data.skills.slice(0, 30) : [],
      experienceSummary: data.experienceSummary || null,
      educationSummary: data.educationSummary || null,
      jobTitles: Array.isArray(data.jobTitles) ? data.jobTitles.slice(0, 15) : []
    };
  } catch {
    return fallbackCvStructure(rawText);
  }
}

export async function generateTailoredDocuments({ cvText, jobDescription, userName }) {
  if (!openai) {
    return {
      tailoredResume: `Tailored resume for ${userName}\n\n${cvText.slice(0, 2500)}\n\nTarget role summary:\n${jobDescription.slice(0, 1200)}`,
      coverLetter: `Dear Hiring Team,\n\nI am excited to apply for this role. My background aligns with your requirements.\n\nSincerely,\n${userName}`
    };
  }

  try {
    const prompt = `Given CV and job description, return JSON with tailoredResume and coverLetter optimized for ATS. CV:\n${cvText.slice(0, 9000)}\n\nJOB:\n${jobDescription.slice(0, 6000)}`;
    const completion = await openai.chat.completions.create({
      model: env.openAiChatModel,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }]
    });

    const data = JSON.parse(completion.choices[0]?.message?.content || '{}');
    return {
      tailoredResume: data.tailoredResume || '',
      coverLetter: data.coverLetter || ''
    };
  } catch {
    return {
      tailoredResume: `Tailored resume for ${userName}\n\n${cvText.slice(0, 2500)}\n\nTarget role summary:\n${jobDescription.slice(0, 1200)}`,
      coverLetter: `Dear Hiring Team,\n\nI am excited to apply for this role. My background aligns with your requirements.\n\nSincerely,\n${userName}`
    };
  }
}
