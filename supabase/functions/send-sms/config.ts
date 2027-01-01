export interface SmsConfig {
  authKey: string;
  otpVariable: string;
  /** DLT registration values. MSG91 applies them through the approved flow template. */
  dlt: { entityId: string; senderId: string; templateId: string };
  msg91TemplateId: string;
}

/** Returns null unless every value is present and well formed. */
export function loadSmsConfig(get: (name: string) => string | undefined): SmsConfig | null {
  const read = (name: string) => get(name)?.trim() ?? "";
  const config: SmsConfig = {
    authKey: read("MSG91_AUTH_KEY"),
    otpVariable: read("MSG91_OTP_VARIABLE") || "otp",
    msg91TemplateId: read("MSG91_TEMPLATE_ID"),
    dlt: {
      entityId: read("DLT_ENTITY_ID"),
      senderId: read("DLT_SENDER_ID"),
      templateId: read("DLT_TEMPLATE_ID"),
    },
  };
  const valid =
    config.authKey !== "" &&
    config.msg91TemplateId !== "" &&
    /^\d{19}$/.test(config.dlt.entityId) &&
    /^\d{19}$/.test(config.dlt.templateId) &&
    /^[A-Za-z]{6}$/.test(config.dlt.senderId);
  return valid ? config : null;
}
