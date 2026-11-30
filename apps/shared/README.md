# Shared

What two or three of the apps use ([ADR-0046](../../docs/adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md)).

- [`tickwave-c/`](tickwave-c/): the C functions over tickwave, for iOS and the web.
- [`test-cases/`](test-cases/): the rules' test cases as data, for the three test suites.
- [`strings/`](strings/): the texts of the three apps, and the script that writes Android's and
  iOS's files from them ([ADR-0050](../../docs/adr/0050-one-source-of-strings-for-the-three-apps.md)).
