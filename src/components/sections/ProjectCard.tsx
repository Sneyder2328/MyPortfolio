import { Calendar, ExternalLink, Smartphone } from "lucide-react";
import { Github } from "../ui/SocialIcons";
import type { Project } from "../../data/projects";
import { useLanguage } from "../../context/LanguageContext";
import { trackEvent } from "../../utils/analytics";
import { AnimatedContainer } from "../ui/AnimatedContainer";

interface ProjectCardProps {
  project: Project;
  index: number;
}

export function ProjectCard({ project, index }: ProjectCardProps) {
  const { language, t } = useLanguage();
  const delays = [0, 100] as const;
  const delay = delays[index % delays.length];

  return (
    <AnimatedContainer
      delay={delay}
      className="group relative bg-zinc-950 border border-white/5 rounded-2xl overflow-hidden hover:border-white/10 transition-all duration-300"
    >
      {/* Project Image */}
      <div className="relative aspect-video overflow-hidden">
        <img
          src={project.image}
          alt={project.title}
          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent" />

        {/* Client Work Badge */}
        {project.clientWork && (
          <span className="absolute top-4 left-4 px-3 py-1 text-xs font-semibold rounded-full bg-white text-black">
            {t("projects.client_badge")}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <h3 className="text-xl font-semibold text-white group-hover:text-white/90 transition-colors">
            {project.title}
          </h3>
          <span className="flex items-center gap-1.5 text-sm text-white/40 shrink-0">
            <Calendar size={14} />
            {project.date}
          </span>
        </div>

        {/* Description */}
        <p className="mb-5 text-white/60 text-sm leading-relaxed">
          {project.description[language]}
        </p>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-6">
          {project.tags.map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-1 text-xs font-medium text-white/60 bg-white/5 rounded-md"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <a
            href={project.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
            onClick={() =>
              trackEvent("project_live_demo", {
                projectId: project.id,
                projectTitle: project.title,
              })
            }
          >
            <ExternalLink size={16} />
            {t("projects.see_live")}
          </a>
          {project.googlePlay && (
            <a
              href={project.googlePlay}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
              onClick={() =>
                trackEvent("project_get_app", {
                  projectId: project.id,
                  projectTitle: project.title,
                })
              }
            >
              <Smartphone size={16} />
              {t("projects.get_app")}
            </a>
          )}
          {project.githubRepo && (
            <a
              href={project.githubRepo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white/60 hover:text-white bg-transparent hover:bg-white/5 rounded-lg transition-colors"
              onClick={() =>
                trackEvent("project_source_code", {
                  projectId: project.id,
                  projectTitle: project.title,
                })
              }
            >
              <Github size={16} />
              {t("projects.github_repo")}
            </a>
          )}
        </div>
      </div>
    </AnimatedContainer>
  );
}

