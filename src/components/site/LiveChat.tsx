import Script from "next/script";

/**
 * Zoho SalesIQ live chat, as on the original site. Off unless NEXT_PUBLIC_ZOHO_SALESIQ_WIDGET (the public widget code
 * from Zoho SalesIQ → Settings → Brands → Installation) is set; the security policy only allows Zoho when it is.
 */
export function LiveChat() {
  const code = process.env.NEXT_PUBLIC_ZOHO_SALESIQ_WIDGET ?? "";
  if (!/^[A-Za-z0-9]{20,200}$/.test(code)) return null;
  return (
    <>
      <Script id="zsiq-init" strategy="lazyOnload">{`window.$zoho=window.$zoho||{};$zoho.salesiq=$zoho.salesiq||{widgetcode:"${code}",values:{},ready:function(){}};`}</Script>
      <Script id="zsiqscript" src="https://salesiq.zoho.com/widget" strategy="lazyOnload" />
    </>
  );
}
