import type { ProfileDto } from "~/Models/Profile/Aecm_Profile";

interface ProfileCardProps {
  objProfile: ProfileDto;
}

export function Aece_ProfileCard(objProps: ProfileCardProps) {
  const { objProfile } = objProps;
  const strDisplayName = objProfile.fullName || objProfile.email || "";
  const strAvatarText = strDisplayName.charAt(0).toUpperCase() || "?";

  return (
    <aside className="profile-card">
      <div className="profile-avatar" aria-label="Avatar">
        {strAvatarText}
      </div>
      <h2 className="profile-card__name">{strDisplayName}</h2>
      <span className="profile-card__badge">{objProfile.role}</span>
    </aside>
  );
}
