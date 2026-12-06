// Eligibility for presentation features. The cloud account also verifies the admin role.
export const isPresentationAccount = (email?: string) =>
  ['isaquelaw@gmail.com', 'lawcontattk@gmail.com'].includes(email?.trim().toLowerCase() ?? '');

export const getAccountPlanCode = (plan: string) =>
  plan === 'vip' ? '123456' : plan === 'free' ? 'free' : '101190';

export const PRESENTATION_COMMISSION_CENTS = 734050;
