import Image from "next/image";
import { FaLinkedin } from "react-icons/fa6";
import { team } from "@/lib/team-data";

function initialsFor(name: string, initials?: string) {
  if (initials) return initials;
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function TeamGrid() {
  return (
    <div className="grid gap-8 sm:grid-cols-3">
      {team.map((member) => (
        <div key={member.name} className="text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-white/20 bg-navy-2 font-display text-xl font-bold text-icy">
            {member.photo ? (
              <Image
                src={member.photo}
                alt={member.name}
                width={80}
                height={80}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              initialsFor(member.name, member.initials)
            )}
          </div>
          <p className="font-display text-base font-bold whitespace-pre-line text-white">
            {member.displayName ?? member.name}
          </p>
          <div className="mt-1 space-y-0.5">
            {member.roles.map((role) => (
              <p key={role} className="text-xs text-blue-light">
                {role}
              </p>
            ))}
          </div>
          <p className="mx-auto mt-3 max-w-[220px] text-[13px] leading-relaxed text-white/65">{member.bio}</p>
          {member.linkedin && (
            <a
              href={member.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${member.name} — LinkedIn`}
              className="mt-3 inline-flex text-white/50 hover:text-white"
            >
              <FaLinkedin size={16} />
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
