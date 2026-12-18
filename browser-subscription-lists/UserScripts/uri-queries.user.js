// ==UserScript==
// @name         JLR - URI Query Param Appender (Walmart & Google)
// @namespace    https://github.com/jesuslopezreynosa/useful-scripts
// @description  Appends query parameters to matching navigation URLs, equivalent to uBlock Origin uritransform rules.
// @match        https://www.walmart.com/search*
// @match        https://www.walmart.com/browse*
// @match        https://www.google.com/search*
// @match        https://google.com/search*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
    "use strict";

    const RULES = Object.freeze([
        {
            hostMatch: (url) => url.hostname === "www.walmart.com" && url.pathname === "/search",
            paramName: "facet",
            paramValue: "retailer_type:Walmart",
            requiresExistingQuery: false,
        },
        {
            hostMatch: (url) => url.hostname === "www.walmart.com" && url.pathname.startsWith("/browse"),
            paramName: "facet",
            paramValue: "retailer_type:Walmart",
            requiresExistingQuery: false,
        },
        {
            hostMatch: (url) =>
                (url.hostname === "www.google.com" || url.hostname === "google.com") &&
                url.pathname === "/search",
            paramName: "udm",
            paramValue: "14",
            requiresExistingQuery: false,
        },
    ]);

    function transformUrl(rawHref) {
        let parsed;
        try {
            parsed = new URL(rawHref);
        } catch {
            return null;
        }

        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
            return null;
        }

        const rule = RULES.find((candidate) => candidate.hostMatch(parsed));
        if (!rule) {
            return null;
        }

        if (parsed.searchParams.has(rule.paramName)) {
            return null;
        }

        if (rule.requiresExistingQuery && parsed.search.length === 0) {
            return null;
        }

        parsed.searchParams.set(rule.paramName, rule.paramValue);
        return parsed.toString();
    }

    function applyRedirect() {
        const nextHref = transformUrl(window.location.href);
        if (nextHref && nextHref !== window.location.href) {
            window.location.replace(nextHref);
        }
    }

    function patchHistoryMethod(methodName) {
        const original = window.history[methodName];
        if (typeof original !== "function") {
            return;
        }

        window.history[methodName] = function patchedHistoryState(state, unused, url) {
            let nextUrl = url;
            if (typeof url === "string" || url instanceof URL) {
                const candidate = new URL(url.toString(), window.location.href);
                const transformed = transformUrl(candidate.toString());
                if (transformed) {
                    nextUrl = transformed;
                }
            }
            const result = original.call(this, state, unused, nextUrl);
            applyRedirect();
            return result;
        };
    }

    patchHistoryMethod("pushState");
    patchHistoryMethod("replaceState");
    window.addEventListener("popstate", applyRedirect, { passive: true });
    applyRedirect();
})();
