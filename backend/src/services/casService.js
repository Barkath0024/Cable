const { generateCode } = require('../utils/helpers');

/**
 * Conditional Access System (CAS) / Subscriber Management System (SMS) Integration Layer.
 *
 * Online payment alone cannot directly push entitlements to a physical Set-Top Box
 * without MSO headend CAS integration. This service provides a clean adapter contract:
 *  - ManualOperatorAdapter (default): Queues entitlement for operator confirmation on headend console.
 *  - FutureCasApiAdapter: Can integrate with Nagra, Irdeto, Conax, ABV, or local MSO SMS APIs.
 */
class ManualOperatorCasAdapter {
  async queueActivation({ subscriptionId, stbNumber, connectionId, channels }) {
    const casReferenceId = generateCode('CAS', 8);
    return {
      adapter: 'manual_operator_confirmation',
      casReferenceId,
      activationStatus: 'pending_operator_confirmation',
      message: `Queued ${channels.length} channels for STB ${stbNumber} (${connectionId}). Awaiting operator headend push.`,
    };
  }

  async confirmActivation({ subscriptionId, stbNumber, operatorUserId, notes }) {
    const casReferenceId = generateCode('CAS-ACT', 8);
    return {
      adapter: 'manual_operator_confirmation',
      casReferenceId,
      activationStatus: 'activated',
      confirmedBy: operatorUserId,
      notes: notes || `Activated on STB ${stbNumber}`,
    };
  }
}

function getCasAdapter() {
  // Future: switch based on platform_settings.cas_integration_mode
  return new ManualOperatorCasAdapter();
}

module.exports = {
  getCasAdapter,
  ManualOperatorCasAdapter,
};
