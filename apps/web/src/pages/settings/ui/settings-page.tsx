import type { CategoryEntry } from "@freenary/api/lib/categories";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect } from "react";
import type { ReactNode } from "react";

import { assistantStatusQueryOptions } from "@/entities/assistant-subscription";
import {
  CategoryPicker,
  useBudgetProfileEditor,
} from "@/features/budget-profile";
import type { ServerBudgetProfile } from "@/features/budget-profile";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";
import { useOauthCallbackError } from "@/shared/auth";
import { DEFAULT_SETTINGS_SECTION } from "@/shared/config";
import type { SettingsSection } from "@/shared/config";

import {
  authAccountsQueryOptions,
  authSessionsQueryOptions,
  CREDENTIAL_PROVIDER_ID,
} from "../api/auth-queries";
import type { LinkedAccount, UserSession } from "../api/auth-queries";
import { useUnsavedChangesWarning } from "../lib/use-unsaved-changes-warning";
import { categoryParentOptions } from "../model/category-parent-options";
import {
  hiddenSectionsOf,
  isSectionShownTo,
  operatorStandingOf,
} from "../model/settings-nav-items";
import type { OperatorStanding } from "../model/settings-nav-items";
import { AssistantPane } from "./assistant-pane";
import { BankAccountsSection } from "./bank-accounts-section";
import { BudgetMonthSection } from "./budget-month-section";
import { BudgetingSection } from "./budgeting-section";
import { CategoriesSection } from "./categories-section";
import { CustomCategoryDialog } from "./custom-category-dialog";
import { DataExportPane } from "./data-export-pane";
import { NotificationsPane } from "./notifications-pane";
import { ProfilePane } from "./profile-pane";
import { RecategoriseSection } from "./recategorise-section";
import { ReportingCurrencySection } from "./reporting-currency-section";
import { SecurityAccountsSection } from "./security-accounts-section";
import type { OAuthProviderOption } from "./security-accounts-section-view";
import { SecurityApiKeysSection } from "./security-api-keys-section";
import { SecurityPasskeysSection } from "./security-passkeys-section";
import { SecurityPasswordSection } from "./security-password-section";
import { SecurityReauthDialog } from "./security-reauth-dialog";
import { SecuritySessionsSection } from "./security-sessions-section";
import { SecurityTwoFactorSection } from "./security-two-factor-section";
import {
  OperatorServiceRow,
  OperatorServiceSection,
  ServicesPane,
} from "./services-pane";
import { SettingsNav } from "./settings-nav";
import {
  AppearancePane,
  SettingsLoadError,
  SettingsPageView,
  SignInPaneView,
} from "./settings-page-view";
import { SettingsPageHeader, SettingsPane } from "./settings-section";
import { UnsavedChangesBar } from "./unsaved-changes-bar";

interface SignInPaneProps {
  accounts: LinkedAccount[] | undefined;
  isAccountsPending: boolean;
  providers: OAuthProviderOption[] | undefined;
}

interface SettingsContentProps extends SignInPaneProps {
  budgetLoadError: ReactNode;
  categories: CategoryEntry[];
  categoriesLoadError: ReactNode;
  hiddenSections: ReadonlySet<SettingsSection>;
  isCategoriesPending: boolean;
  isPending: boolean;
  isSessionsPending: boolean;
  operatorStanding: OperatorStanding;
  section: SettingsSection;
  serverProfile: ServerBudgetProfile | undefined;
  sessions: UserSession[] | undefined;
}

const SignInPane = ({
  accounts,
  isAccountsPending,
  providers,
}: SignInPaneProps) => (
  <SignInPaneView
    linkedAccounts={
      <SecurityAccountsSection
        accounts={accounts}
        isPending={isAccountsPending}
        providers={providers}
      />
    }
    passkeys={<SecurityPasskeysSection />}
    password={
      <SecurityPasswordSection
        accounts={accounts}
        isPending={isAccountsPending}
      />
    }
    twoFactor={
      <SecurityTwoFactorSection
        hasPassword={accounts?.some(
          (account) => account.providerId === CREDENTIAL_PROVIDER_ID
        )}
        isAccountsPending={isAccountsPending}
      />
    }
  />
);

const SettingsContent = ({
  accounts,
  budgetLoadError,
  categories,
  categoriesLoadError,
  hiddenSections,
  isAccountsPending,
  isCategoriesPending,
  isPending,
  isSessionsPending,
  operatorStanding,
  providers,
  section,
  serverProfile,
  sessions,
}: SettingsContentProps) => {
  const editor = useBudgetProfileEditor(serverProfile, categories);
  useUnsavedChangesWarning(editor.isDirty);
  const navigate = useNavigate();
  const isShown = isSectionShownTo(section, operatorStanding, hiddenSections);
  const isHiddenFromThisAccount =
    !isShown && (operatorStanding === "member" || hiddenSections.has(section));

  useEffect(() => {
    if (isHiddenFromThisAccount) {
      void navigate({
        replace: true,
        search: { section: DEFAULT_SETTINGS_SECTION },
        to: "/settings",
      });
    }
  }, [isHiddenFromThisAccount, navigate]);

  const isOperator = operatorStanding === "operator";

  const panes = {
    account: (
      <SettingsPageHeader
        description={m.settings_tab_account_description()}
        title={m.settings_tab_account()}
      >
        <ProfilePane />
        <SignInPane
          accounts={accounts}
          isAccountsPending={isAccountsPending}
          providers={providers}
        />
        {isOperator ? (
          <OperatorServiceSection
            description={m.settings_operator_email_description()}
            integrationId="email"
            title={m.settings_operator_email_title()}
          />
        ) : null}
      </SettingsPageHeader>
    ),
    assistant: (
      <AssistantPane>
        {isOperator ? (
          <OperatorServiceSection
            description={m.settings_operator_assistant_description()}
            integrationId="assistant"
            title={m.settings_operator_assistant_title()}
          />
        ) : null}
      </AssistantPane>
    ),
    "bank-accounts": (
      <BankAccountsSection>
        {isOperator ? (
          <OperatorServiceSection
            description={m.settings_operator_banking_description()}
            integrationId="banking"
            title={m.settings_operator_banking_title()}
          />
        ) : null}
      </BankAccountsSection>
    ),
    budget: (
      <SettingsPageHeader
        description={m.settings_tab_budget_categories_description()}
        title={m.settings_tab_budget_categories()}
      >
        <BudgetingSection
          addLine={editor.addLine}
          budgetMonth={<BudgetMonthSection />}
          categories={categories}
          currency={editor.currency}
          errors={editor.errors}
          isPending={isPending}
          lines={editor.lines}
          loadError={budgetLoadError}
          moveLine={editor.moveLine}
          removeLine={editor.removeLine}
          renderCategoryPicker={(picker) => <CategoryPicker {...picker} />}
          renderNewCategoryDialog={(dialog) => (
            <CustomCategoryDialog
              edited={null}
              onCreated={dialog.handleCreated}
              onOpenChange={dialog.handleOpenChange}
              open={dialog.open}
              parentOptions={categoryParentOptions({
                categories,
                editedHasSubcategories: false,
                editedKey: null,
              })}
            />
          )}
          reorderLines={editor.reorderLines}
          reportingCurrency={<ReportingCurrencySection />}
          updateLine={editor.updateLine}
        />
        <CategoriesSection
          categories={categories}
          isPending={isCategoriesPending}
          loadError={categoriesLoadError}
        />
        <SettingsPane
          description={m.settings_categorisation_group_description()}
          title={m.settings_categorisation_group_title()}
        >
          {isOperator ? (
            <OperatorServiceRow integrationId="categorisation" />
          ) : null}
          <RecategoriseSection />
        </SettingsPane>
      </SettingsPageHeader>
    ),
    devices: (
      <SettingsPageHeader
        description={m.settings_tab_devices_description()}
        title={m.settings_tab_devices()}
      >
        <SecuritySessionsSection
          isPending={isSessionsPending}
          sessions={sessions}
        />
        <SecurityApiKeysSection />
      </SettingsPageHeader>
    ),
    export: (
      <SettingsPageHeader
        description={m.settings_tab_export_description()}
        title={m.settings_tab_data()}
      >
        <DataExportPane />
      </SettingsPageHeader>
    ),
    preferences: (
      <SettingsPageHeader
        description={m.settings_tab_preferences_description()}
        title={m.settings_tab_preferences()}
      >
        <AppearancePane />
        <NotificationsPane />
      </SettingsPageHeader>
    ),
    services: (
      <SettingsPageHeader
        description={m.settings_server_page_description()}
        title={m.settings_tab_server()}
      >
        <ServicesPane />
      </SettingsPageHeader>
    ),
  } satisfies Record<SettingsSection, ReactNode>;

  return (
    <SettingsPageView
      nav={
        <SettingsNav
          hidden={hiddenSections}
          section={section}
          standing={operatorStanding}
        />
      }
      pane={isShown ? panes[section] : null}
      unsavedChanges={
        <UnsavedChangesBar
          changeCount={editor.changeCount}
          hasErrors={editor.errors.size > 0}
          isSaving={editor.isSaving}
          onCancel={() => editor.reset()}
          onReview={
            section === "budget"
              ? undefined
              : () => {
                  void navigate({
                    search: { section: "budget" },
                    to: "/settings",
                  });
                }
          }
          onSave={() => editor.save(null)}
        />
      }
    >
      <SecurityReauthDialog
        hasPassword={
          accounts?.some(
            (account) => account.providerId === CREDENTIAL_PROVIDER_ID
          ) === true
        }
      />
    </SettingsPageView>
  );
};

export const SettingsPage = () => {
  const { error, section } = useSearch({ from: "/_auth/settings" });
  const navigate = useNavigate();

  useOauthCallbackError(error, () => {
    void navigate({ replace: true, search: { section }, to: "/settings" });
  });

  const categoriesQuery = useQuery(orpc.settings.listCategories.queryOptions());
  const profileQuery = useQuery(orpc.settings.getBudgetProfile.queryOptions());
  const capabilitiesQuery = useQuery(orpc.auth.capabilities.queryOptions());
  const sessionsQuery = useQuery(authSessionsQueryOptions());
  const accountsQuery = useQuery(authAccountsQueryOptions());
  const instanceStatusQuery = useQuery(orpc.instance.status.queryOptions());
  const assistantStatusQuery = useQuery(assistantStatusQueryOptions());

  const operatorStanding = operatorStandingOf({
    isOperator: instanceStatusQuery.data?.isOperator,
    isPending: instanceStatusQuery.isPending,
  });

  const retryBudget = () => {
    void categoriesQuery.refetch();
    void profileQuery.refetch();
  };

  const categoriesLoadError = categoriesQuery.isError ? (
    <SettingsLoadError
      isRetrying={categoriesQuery.isFetching}
      onRetry={() => {
        void categoriesQuery.refetch();
      }}
    />
  ) : null;

  const budgetLoadError =
    categoriesQuery.isError || profileQuery.isError ? (
      <SettingsLoadError
        isRetrying={categoriesQuery.isFetching || profileQuery.isFetching}
        onRetry={retryBudget}
      />
    ) : null;

  return (
    <SettingsContent
      accounts={accountsQuery.data}
      budgetLoadError={budgetLoadError}
      categories={categoriesQuery.data?.categories ?? []}
      categoriesLoadError={categoriesLoadError}
      hiddenSections={hiddenSectionsOf(
        assistantStatusQuery.data,
        operatorStanding
      )}
      isAccountsPending={accountsQuery.isPending || capabilitiesQuery.isPending}
      isCategoriesPending={categoriesQuery.isPending}
      isPending={categoriesQuery.isPending || profileQuery.isPending}
      isSessionsPending={sessionsQuery.isPending}
      operatorStanding={operatorStanding}
      providers={capabilitiesQuery.data?.oauth}
      section={section}
      serverProfile={profileQuery.data}
      sessions={sessionsQuery.data}
    />
  );
};
