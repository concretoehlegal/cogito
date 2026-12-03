/*
 * Conta (ADR-012). Na 1.0 não há cadastro nem login: o COGITO funciona inteiro sem conta, e nenhuma tela de login
 * simulada existe. Esta é a interface que a camada Connect (1.4) vai implementar com um provedor de verdade.
 */
import { createEntitlements, type Entitlements } from './entitlements.ts';

export interface Account { kind: 'local'; signedIn: false }

export interface AccountService {
  current(): Account;
  entitlements(): Entitlements;
}

const LOCAL: Account = { kind: 'local', signedIn: false };
const FREE = createEntitlements('free', 'local');

export const accountService: AccountService = {
  current: () => LOCAL,
  entitlements: () => FREE,
};
