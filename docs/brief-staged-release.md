# December 2026 staged production release

The production growth database and three new functions are installed. The Lake Geneva planner is enabled in review-only mode. The production Facebook and confirmation-email gates are disabled.

This commit deliberately restores the previously tested public signup form and legacy direct insert helper, together with the matching mobile regression and privacy wording, until a verified Turnstile site/secret pair, Resend sender, and designated inbox are available. Existing signup availability is preserved; no new subscribers are represented as confirmed by the consent dashboard. The separate confirmation route and server opt-in implementation remain installed and tested. Do not enable paid acquisition or bulk newsletter sending while new subscribers still use the legacy path.

The complete tested confirmed-opt-in frontend is retained at commit a4a5258bf5ce7290c4b7c0cfe3488a3e22ffc8d3. To cut over, restore the five files changed by this staging commit from that commit (not the entire tree), run full tests, configure the real provider credentials and VITE_BRIEF_TURNSTILE_SITE_KEY, verify the designated-recipient confirmation and unsubscribe flow, and apply the scoped activation SQL to revoke public legacy INSERT. Coordinate frontend and database activation. Do not use Turnstile test credentials in production. Update privacy copy when the new path is actually enabled. Keep the old route unavailable after cutover rather than adding a fallback.

Before enabling Facebook: verify an authorized city-specific Page and supported Graph version, configure its token in Vault, check permissions and the existing legacy social queue, and perform a designated-account test. No social posting or spend is enabled by this release.
