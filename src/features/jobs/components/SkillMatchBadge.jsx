import { getMatchBadgeMeta, scoreMatch } from '../../../utils/scoreMatch';
import { useTargetSkills } from '../hooks/useTargetSkills';

export function SkillMatchBadge({ job }) {
  const { targetSkills } = useTargetSkills();
  const score = scoreMatch({ target_skills: targetSkills }, job);
  const badge = getMatchBadgeMeta(score);

  if (!badge) return null;

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
      title={`Matched against: ${targetSkills.join(', ')}`}
    >
      {badge.label}
    </span>
  );
}
