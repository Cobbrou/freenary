import { useProfileName } from "../model/use-profile-name";
import { ProfilePaneView } from "./profile-pane-view";

export const ProfilePane = () => {
  const { isSaving, name, save } = useProfileName();

  return <ProfilePaneView isSaving={isSaving} name={name} onSave={save} />;
};
