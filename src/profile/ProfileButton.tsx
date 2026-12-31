import { useReducer, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from '../components/Avatar';
import { Looks } from '../components/Looks';
import { loadProfile, saveProfile, type Profile } from './profile';
import { ProfileEditor } from './ProfileEditor';
import { ProfileSheet } from './ProfileSheet';

interface Props {
  className: string;
  // Shows the history and the badges first, and the editor on demand.
  hasDetails?: boolean;
  children?: (profile: Profile) => ReactNode;
  onChange?: (profile: Profile) => void;
}

// Shows my picture and opens my profile. The windows are outside of the page,
// because Enter in the name field would send the form around this button.
export function ProfileButton({
  className,
  hasDetails = false,
  children,
  onChange,
}: Props) {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const profile = loadProfile();
  const [isOpen, setIsOpen] = useState(false);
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
        aria-label={children ? undefined : 'Your profile'}
        onClick={() => (hasDetails ? setIsOpen(true) : setIsEditing(true))}
      >
        <Avatar player={0} name={profile.name || 'You'} aria-hidden />
        {children?.(profile)}
      </button>
      {createPortal(
        <Looks looks={[profile.look]}>
          {isOpen && (
            <ProfileSheet
              profile={profile}
              onEdit={() => setIsEditing(true)}
              onClose={() => setIsOpen(false)}
            />
          )}
          {isEditing && (
            <ProfileEditor
              look={profile.look}
              name={profile.name}
              taken={[]}
              onLook={(look) => change({ look })}
              onName={(name) => change({ name })}
              onClose={() => setIsEditing(false)}
            />
          )}
        </Looks>,
        document.body,
      )}
    </Looks>
  );
}
