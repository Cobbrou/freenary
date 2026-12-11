import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  boursorama,
  institutions,
} from "#src/web/features/bank-connection/fixtures";
import {
  categories,
  lines,
  renderCategoryPicker,
} from "#src/web/features/budget-profile/fixtures";
import { BankConnectionPanelView } from "@/features/bank-connection/ui/bank-connection-panel-view";
import { BudgetLineList } from "@/features/budget-profile/ui/budget-line-list";
import { ONBOARDING_STEPS } from "@/pages/onboarding/model/steps";
import { BankConnectionStepView } from "@/pages/onboarding/ui/bank-connection-step-view";
import { BudgetSetupStepView } from "@/pages/onboarding/ui/budget-setup-step-view";
import { OnboardingWizardView } from "@/pages/onboarding/ui/onboarding-wizard-view";

const panel = (
  <BankConnectionPanelView
    banks={institutions}
    connecting={null}
    connections={[boursorama]}
    disconnectingId={null}
    isBanksError={false}
    isBanksPending={false}
    isConnectionsMissing={false}
    isConnectionsPending={false}
    onConnect={fn()}
    onDisconnect={fn()}
    onReconnect={fn()}
    taxCountries={["FR"]}
  />
);

const editor = (
  <BudgetLineList
    addLine={fn()}
    categories={categories}
    currency="EUR"
    errors={new Map()}
    lines={lines}
    moveLine={fn()}
    removeLine={fn()}
    renderCategoryPicker={renderCategoryPicker}
    reorderLines={fn()}
    updateLine={fn()}
  />
);

const steps = [
  ONBOARDING_STEPS.country,
  ONBOARDING_STEPS.budgetMonth,
  ONBOARDING_STEPS.history,
  ONBOARDING_STEPS.bank,
  ONBOARDING_STEPS.budget,
] as const;

const meta = preview.meta({
  args: {
    bankStep: (
      <BankConnectionStepView
        bankLinking="available"
        connectedCount={1}
        onBack={fn()}
        onContinue={fn()}
        panel={panel}
      />
    ),
    budgetMonth: { anchor: "DAY_OF_MONTH", country: null, startDay: 1 },
    budgetStep: (
      <BudgetSetupStepView
        editor={editor}
        hasValidLines
        isBusy={false}
        isLoadError={false}
        isLoading={false}
        onBack={fn()}
        onFinish={fn()}
        onSave={fn()}
      />
    ),
    connectedCount: 1,
    direction: 1,
    history: { count: 3, date: "2026-09-10", mode: "fresh", period: "months" },
    isCompleting: false,
    isPending: false,
    isSavingHistory: false,
    onBack: fn(),
    onBudgetMonthChange: fn(),
    onBudgetMonthContinue: fn(),
    onCountriesChange: fn(),
    onCountryContinue: fn(),
    onHistoryChange: fn(),
    onHistoryContinue: fn(),
    onSignOut: fn(),
    step: ONBOARDING_STEPS.country,
    steps,
    taxCountries: ["FR"],
  },
  component: OnboardingWizardView,
  title: "App/Pages/Onboarding/Onboarding wizard",
});

export const Country = meta.story({});

export const BudgetMonth = meta.story({
  args: { step: ONBOARDING_STEPS.budgetMonth },
});

export const History = meta.story({ args: { step: ONBOARDING_STEPS.history } });

export const Bank = meta.story({ args: { step: ONBOARDING_STEPS.bank } });

export const Budget = meta.story({ args: { step: ONBOARDING_STEPS.budget } });

export const Finishing = meta.story({
  args: { isCompleting: true, step: ONBOARDING_STEPS.budget },
});

export const Pending = meta.story({ args: { isPending: true } });
