import { useState } from "react";
import { SKILL_GROUPS, SKILL_PROJECTS, type ProjectKey } from "../data/skills";

/*
  Skills are listed, never rated. Choosing a project highlights the skills it used;
  choosing a skill highlights the projects that used it. It works the same with a
  mouse, a keyboard or a tap.
*/
const SkillsMap = () => {
  const [project, setProject] = useState<ProjectKey | null>(null);
  const [skill, setSkill] = useState<string | null>(null);

  const skillUsed = (used: ProjectKey[]) => (project ? used.includes(project) : null);
  const projectUsed = (key: ProjectKey) => {
    if (!skill) return null;
    for (const g of SKILL_GROUPS) {
      const s = g.skills.find((x) => x.name === skill);
      if (s) return s.used.includes(key);
    }
    return false;
  };

  return (
    <section id="skills" className="skills section" aria-labelledby="skills-title">
      <div className="wrap">
        <div className="kicker mono">
          <span>skills</span>
          <span className="rule" />
          <span>what I used, and where</span>
        </div>
        <h2 id="skills-title" className="h2" data-reveal>
          Tools, tied to the work
        </h2>
        <p className="body skills-intro">
          Choose a project to see what went into it, or a skill to see where I used it.
        </p>

        <div className="skills-projects" role="group" aria-label="Projects">
          {SKILL_PROJECTS.map((p) => {
            const lit = projectUsed(p.key);
            return (
              <button
                type="button"
                key={p.key}
                className="skills-project"
                aria-pressed={project === p.key}
                data-lit={lit === null ? undefined : lit ? "1" : "0"}
                onClick={() => {
                  setSkill(null);
                  setProject(project === p.key ? null : p.key);
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="skills-groups">
          {SKILL_GROUPS.map((g) => (
            <div className="skills-group" key={g.name}>
              <h3 className="mono skills-group-name">{g.name}</h3>
              <ul className="skills-list">
                {g.skills.map((s) => {
                  const lit = skillUsed(s.used);
                  return (
                    <li key={s.name}>
                      <button
                        type="button"
                        className="skill"
                        aria-pressed={skill === s.name}
                        data-lit={lit === null ? undefined : lit ? "1" : "0"}
                        data-linked={s.used.length ? "1" : undefined}
                        onClick={() => {
                          setProject(null);
                          setSkill(skill === s.name ? null : s.name);
                        }}
                      >
                        {s.name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <p className="mono muted skills-note" aria-live="polite">
          {project
            ? `${SKILL_GROUPS.flatMap((g) => g.skills).filter((s) => s.used.includes(project)).length} skills used in ${
                SKILL_PROJECTS.find((p) => p.key === project)?.label
              }`
            : skill
              ? (() => {
                  const s = SKILL_GROUPS.flatMap((g) => g.skills).find((x) => x.name === skill);
                  if (!s || !s.used.length) return `${skill}: on my résumé, not tied to one project here`;
                  return `${skill}: used in ${s.used
                    .map((k) => SKILL_PROJECTS.find((p) => p.key === k)?.label)
                    .join(", ")}`;
                })()
              : "nothing selected"}
        </p>
      </div>
    </section>
  );
};

export default SkillsMap;
