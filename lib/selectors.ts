/**
 * Central selector map — THE ONLY FILE you should need to touch when the DOM differs.
 * Defaults are inferred from dashboard screenshots (placeholder "Ask anything...",
 * agent chips "Expense"/"Invoicing", left-nav Settings > Integrations).
 * The Path-1 browser-Claude run's "DOM RECON" block gives the exact strings — paste them here.
 */
export const SEL = {
  // login page
  loginEmail: 'input[type="email"], input[name="email"]',
  loginPassword: 'input[type="password"]',
  loginSubmit: 'button[type="submit"]',

  // chat surface
  chatInput: '[placeholder*="Ask anything"]',
  sendButton: 'button:has(svg):right-of([placeholder*="Ask anything"])', // fallback: press Enter
  attachButton: 'button:left-of([placeholder*="Ask anything"])',          // the "+"
  fileInput: 'input[type="file"]',
  agentChipExpense: 'text=Expense',
  agentChipInvoicing: 'text=Invoicing',
  // any rendered assistant message bubble — ADJUST after DOM recon:
  assistantMessage: '[data-role="assistant"], [class*="message"], [class*="response"]',

  // navigation
  navSettings: 'text=Settings',
  navIntegrations: 'text=Integrations',
  navApprovals: 'text=Approvals',
  navHome: 'text=Home',
};
