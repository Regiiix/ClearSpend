import {
  INITIAL_TRANSACTIONS,
  INITIAL_BUDGET_GOALS,
  INITIAL_ACCOUNTS,
  INITIAL_SAVINGS_GOALS,
  INITIAL_RECURRING_RULES,
  INITIAL_CARDS,
  CURRENCIES,
} from '@/lib/constants';

export function seedDemoStorage(): void {
  localStorage.setItem('budget_app_transactions_v2', JSON.stringify(INITIAL_TRANSACTIONS));
  localStorage.setItem('budget_app_budgets_v2', JSON.stringify(INITIAL_BUDGET_GOALS));
  localStorage.setItem('budget_app_accounts_v1', JSON.stringify(INITIAL_ACCOUNTS));
  localStorage.setItem('budget_app_savings_goals_v1', JSON.stringify(INITIAL_SAVINGS_GOALS));
  localStorage.setItem('budget_app_recurring_rules_v1', JSON.stringify(INITIAL_RECURRING_RULES));
  localStorage.setItem('budget_app_custom_categories_v1', JSON.stringify([]));
  localStorage.setItem('budget_app_currency_v2', JSON.stringify(CURRENCIES[0]));
  localStorage.setItem('budget_app_wallet_cards_v1', JSON.stringify(INITIAL_CARDS));
  localStorage.setItem(
    'budget_app_user_profile_v2',
    JSON.stringify({
      name: 'Alex Rivera',
      email: 'hello@clearspend.local',
      avatarUrl: '',
      greetingSubtitle: 'Track your spending, budgets, and cash flow at a glance',
      projectsCount: 26,
      followersCount: 356,
      followingCount: 68,
    })
  );
  localStorage.setItem('budget_app_onboarded_v1', 'true');
  localStorage.setItem('budget_app_demo_mode_v1', 'true');
}
