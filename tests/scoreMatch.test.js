import { describe, expect, it } from 'vitest';
import { DEFAULT_TARGET_SKILLS } from '../src/utils/applicationHelpers';
import {
  analyzeSkillMatch,
  computeMatchScore,
  getMatchBadgeMeta,
  normalizeSkills,
  scoreMatch,
} from '../src/utils/scoreMatch';

describe('scoreMatch utility', () => {
  it('normalizes and deduplicates skills case-insensitively', () => {
    expect(normalizeSkills([' React ', 'react', '', 'Node.js', 42, 'SQL'])).toEqual([
      'React',
      'Node.js',
      'SQL',
    ]);
  });

  it('computes 0-100 match scores against job tags and description and supports custom aliases', () => {
    const highMatchJob = {
      title: 'Senior Full Stack Engineer',
      tags: ['React', 'JavaScript', 'Tailwind CSS', 'SQL'],
      description: 'Build reliable backend APIs with Node.js and Postgres.',
    };
    expect(scoreMatch({ target_skills: DEFAULT_TARGET_SKILLS }, highMatchJob)).toBe(100);

    const aliasJob = {
      title: 'Platform Engineer',
      tags: ['k8s'],
      description: 'Run Kubernetes clusters.',
    };
    expect(scoreMatch({ target_skills: ['Kubernetes'] }, aliasJob, { kubernetes: ['k8s'] })).toBe(100);

    const mediumMatchJob = {
      title: 'Frontend Developer',
      tags: ['React', 'JavaScript', 'CSS'],
      description: 'Style interfaces using Tailwind CSS.',
    };
    const analysis = analyzeSkillMatch(mediumMatchJob, DEFAULT_TARGET_SKILLS);
    expect(analysis.score).toBe(60);
    expect(analysis.matchedSkills).toEqual(['React', 'JavaScript', 'Tailwind CSS']);
    expect(analysis.missingSkills).toEqual(['SQL', 'Node.js']);
  });

  it('respects token boundaries so SQL does not match NoSQL and Java does not match JavaScript', () => {
    const job = {
      title: 'JavaScript Engineer',
      tags: ['JavaScript', 'NoSQL'],
      description: 'Work with MongoDB and NoSQL databases.',
    };

    expect(computeMatchScore(job, ['Java', 'SQL'])).toBe(0);
    expect(computeMatchScore(job, ['JavaScript', 'SQL'])).toBe(50);
  });

  it('returns null when unscorable and reweights dimensions when profile preferences exist', () => {
    expect(scoreMatch({ target_skills: DEFAULT_TARGET_SKILLS }, null)).toBeNull();
    expect(scoreMatch({ target_skills: [] }, { title: 'Engineer', tags: ['React'], description: '' })).toBeNull();
    expect(scoreMatch({ target_skills: ['React'] }, { title: '', tags: [], description: '' })).toBeNull();

    const weighted = scoreMatch(
      { target_skills: ['React'], workMode: 'Remote', experienceLevel: '2-5' },
      { title: 'React Dev', tags: ['React'], workMode: 'On-site', experienceLevel: '2-5' },
    );
    expect(weighted).toBe(85);
  });

  it('maps scores to emerald (80%+), amber (50-79%), and slate (<50%) badge styles or null', () => {
    expect(getMatchBadgeMeta(null)).toBeNull();
    const high = getMatchBadgeMeta(80);
    expect(high.tier).toBe('high');
    expect(high.label).toBe('80% match');
    expect(high.className).toContain('emerald');

    const medium = getMatchBadgeMeta(65);
    expect(medium.tier).toBe('medium');
    expect(medium.label).toBe('65% match');
    expect(medium.className).toContain('amber');

    const low = getMatchBadgeMeta(40);
    expect(low.tier).toBe('low');
    expect(low.label).toBe('40% match');
    expect(low.className).toContain('slate');
  });
});
