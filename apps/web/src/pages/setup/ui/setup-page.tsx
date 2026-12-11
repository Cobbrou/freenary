import { useSetup } from "../model/use-setup";
import { SetupPageView } from "./setup-page-view";

export const SetupPage = () => <SetupPageView setup={useSetup()} />;
