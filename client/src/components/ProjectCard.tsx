import type { Project } from '@shared/schema';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ProjectCardProps {
  project: Project;
  siteUrl?: string;
  accentColor?: string;
}

export function ProjectCard({ project, siteUrl, accentColor = '#9e9e9e' }: ProjectCardProps) {
  const gradientStyle = {
    background: `linear-gradient(135deg, ${accentColor}15, ${accentColor}10)`,
    borderColor: `${accentColor}33`,
  };

  const card = (
    <Card
      className="group relative overflow-hidden aspect-[16/10] hover-elevate active-elevate-2 transition-all duration-300 cursor-pointer border card-mobile-light"
      style={gradientStyle}
      data-testid={`card-project-${project.endpoint}`}
    >
      <div className="absolute inset-0">
        <div
          className="absolute inset-0 opacity-20 bg-cover bg-center transition-opacity duration-300 group-hover:opacity-40"
          style={{
            backgroundImage: `url(/api/projects/${project.endpoint}/picture)`,
            backgroundColor: `${accentColor}20`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
      </div>
      <div className="relative h-full p-6 flex flex-col justify-end">
        <h3 className="font-display font-semibold text-lg mb-2" data-testid={`text-project-name-${project.endpoint}`}>{project.name}</h3>
        <div className="flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className="text-xs"
              style={{ borderColor: `${accentColor}40` }}
            >
              {tag}
            </Badge>
          ))}
        </div>
      </div>
    </Card>
  );

  if (!siteUrl) {
    return card;
  }

  return (
    <a
      href={`${siteUrl}/projects/${project.endpoint}`}
      target="_blank"
      rel="noopener noreferrer"
      className="block"
      data-testid={`link-project-${project.endpoint}`}
    >
      {card}
    </a>
  );
}
