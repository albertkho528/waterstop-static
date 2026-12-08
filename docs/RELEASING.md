# Releasing Waterstop

GitHub Releases describe a reviewed source snapshot. Production is deployed separately by maintainers; creating a tag or GitHub Release is not a deploy or a rollback. Changes to deployment files and production pushes require maintainer review.

## Prepare a release

1. Review `CHANGELOG.md`, use a `vMAJOR.MINOR.PATCH` tag, and keep the version in `package.json` aligned for future releases. Use a patch for fixes, a minor version for compatible site additions, and a major version for intentional breaking changes such as removed public URLs without redirects.
2. On the exact source commit, run the [contributor checks](../CONTRIBUTING.md#before-opening-a-pull-request). Record the commit SHA and note which checks passed.
3. If the release is described as live, independently confirm the deployed revision and smoke-test all three homepages and catalogues. Check language links, sitemap, structured data, and quote link text without sending messages.
4. Draft the GitHub release against the exact verified source commit. Summarize visitor-facing changes, validation, and known limits. State whether it documents an already-live version. Do not put credentials, customer data, or private infrastructure details in release notes.
5. Review and publish the GitHub release. Confirm the release page points to the intended tag and commit. Do not move an existing public tag; release a new patch for a correction.

Search Console recrawls and rankings are not release checks. After a relevant structured-data fix is live, the site owner can request Google’s separate validation.
