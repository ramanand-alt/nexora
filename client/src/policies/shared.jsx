// src/data/policies/shared.jsx
import React from 'react';

export const COMPANY = 'Riseup-Tech Software Company.';
export const WEBSITE = 'https://nexora.riseuptech.com.np';
export const EMAIL = 'mail@riseuptech.com.np';

export function DocHeader({ code, version, lastUpdated, effective, minAge, contactLabel, contactEmail }) {
  return (
    <div className="mb-8 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
      <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        <div><dt className="inline font-semibold">Operated by: </dt><dd className="inline">{COMPANY}</dd></div>
        <div><dt className="inline font-semibold">Product Name: </dt><dd className="inline">Nexora</dd></div>
        {code && <div><dt className="inline font-semibold">Document Code: </dt><dd className="inline">{code}</dd></div>}
        {version && <div><dt className="inline font-semibold">Document Version: </dt><dd className="inline">{version}</dd></div>}
        {effective && <div><dt className="inline font-semibold">Effective Date: </dt><dd className="inline">{effective}</dd></div>}
        {lastUpdated && <div><dt className="inline font-semibold">Last Updated: </dt><dd className="inline">{lastUpdated}</dd></div>}
        {minAge && <div><dt className="inline font-semibold">Minimum Age: </dt><dd className="inline">{minAge}</dd></div>}
        <div><dt className="inline font-semibold">Jurisdiction: </dt><dd className="inline">Nepal</dd></div>
        <div><dt className="inline font-semibold">Website: </dt>
          <dd className="inline"><a href={WEBSITE} className="text-[#00A3FF] hover:underline">{WEBSITE}</a></dd>
        </div>
        {contactEmail && (
          <div><dt className="inline font-semibold">{contactLabel || 'Contact'}: </dt>
            <dd className="inline"><a href={`mailto:${contactEmail}`} className="text-[#00A3FF] hover:underline">{contactEmail}</a></dd>
          </div>
        )}
      </dl>
    </div>
  );
}

export const H2 = ({ children, id }) => (
  <h2 id={id} className="text-xl font-semibold text-gray-900 mt-8 mb-3 scroll-mt-24">{children}</h2>
);
export const H3 = ({ children }) => (
  <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-2">{children}</h3>
);
export const P = ({ children }) => <p className="leading-relaxed text-gray-700 mb-3">{children}</p>;
export const UL = ({ children }) => <ul className="list-disc pl-6 space-y-1 text-gray-700 mb-3">{children}</ul>;
export const OL = ({ children }) => <ol className="list-decimal pl-6 space-y-1 text-gray-700 mb-3">{children}</ol>;
export const Strong = ({ children }) => <strong className="font-semibold text-gray-900">{children}</strong>;