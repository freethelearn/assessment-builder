// Header, open source banner and footer shared by every page.

export function Logo({ config, href = '../' }) {
  return (
    <a href={href} className="flex items-center gap-3">
      {config.logo ? (
        <img src={config.logo} alt="" className="h-9 w-auto" />
      ) : (
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-ink font-display text-lg font-extrabold text-brand">F</span>
      )}
      <span className="font-display text-lg font-bold leading-tight">
        {config.organization ? <>{config.organization}<span className="block text-xs font-medium text-ink/60">Assessment Builder</span></> : <>Free the Learn<span className="block text-xs font-medium text-ink/60">Assessment Builder</span></>}
      </span>
    </a>
  );
}

export function OpenSourceBanner({ config, variant = 'builder', hostingHref = '../#open-source' }) {
  if (config.showOpenSourceBanner === false) return null;
  const repo = config.repoUrl || 'https://freethelearn.com';
  return (
    <div className="no-print bg-ink px-4 py-2.5 text-center text-sm text-paper">
      {variant === 'student' ? (
        <>
          <strong className="text-brand">Practice view.</strong> Nothing you type is saved or sent anywhere. This free, open source tool can be hosted by your school or district to give assessments online and collect answers.{' '}
          <a href={repo} className="underline decoration-brand underline-offset-2">Learn more</a>
        </>
      ) : (
        <>
          {config.repoUrl ? (
            <>
              <strong className="text-brand">Free and open source.</strong> This site does not save a copy of your assessment. Your district can host its own copy and customize it.{' '}
              <a href={config.repoUrl} className="underline decoration-brand underline-offset-2">Get the code</a>
            </>
          ) : (
            <>
              <strong className="text-brand">Free to use. No account needed.</strong> This site does not save a copy of your assessment. Public code release planned.{' '}
              <a href={hostingHref} className="underline decoration-brand underline-offset-2">How hosting will work</a>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function Footer({ config }) {
  return (
    <footer className="no-print mt-16 border-t border-ink/10 py-8 text-sm text-ink/60">
      <div className="mx-auto max-w-6xl px-5">
        <p>
          {config.siteName}. Code under the MIT license; questions and passages under CC BY 4.0, written for this project.
          Questions are aligned to the Common Core State Standards and modeled on the CAASPP Smarter Balanced blueprints.
          Not affiliated with or endorsed by the California Department of Education or Smarter Balanced.
        </p>
        <p className="mt-2">Common Core State Standards © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.</p>
        {config.supportEmail && <p className="mt-2">Questions: <a className="underline" href={`mailto:${config.supportEmail}`}>{config.supportEmail}</a></p>}
      </div>
    </footer>
  );
}
