export const $ = window.jQuery;
export const CouponURLs = window.CouponURLs;
export const __ = (window.wp.i18n && window.wp.i18n.__) || ((text) => text);

// save the ref for later use
(window as any).cprReact = [
    window.React,
    window.ReactDOM,
    (window as any).ReactJSXRuntime,
];
