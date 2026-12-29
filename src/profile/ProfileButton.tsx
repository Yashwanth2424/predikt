import { useReducer, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from '../components/Avatar';
import { Looks } from '../components/Looks';
import { loadProfile, saveProfile, type Profile } from './profile';
import { ProfileEditor } from './ProfileEditor';

interface Props {
  className: string;
  children?: (profile: Profile) => ReactNode;
  onChange?: (profile: Profile) => void;
}

// Shows my picture and opens my profile. The window is outside of the page,
// because Enter in its name field would send the form around this button.
export function ProfileButton({ className, children, onChange }: Props) {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const profile = loadProfile();
  const [isEditing, setIsEditing] = useState(false);

  const change = (part: Partial<Profile>) => {
    saveProfile(part);
    refresh();
    onChange?.(loadProfile());
  };

  return (
    <Looks looks={[profile.look]}>
      <button
        type="button"
        className={className}
        aria-label="Your profile"
        onClick={() => setIsEditing(true)}
      >
        <Avatar player={0} name={profile.name || 'You'} />
        {children?.(profile)}
      </button>
      {isEditing &&
        createPortal(
          <ProfileEditor
            look={profile.look}
            name={profile.name}
            taken={[]}
            onLook={(look) => change({ look })}
            onName={(name) => change({ name })}
            onClose={() => setIsEditing(false)}
          />,
          document.body,
        )}
    </Looks>
  );
}
