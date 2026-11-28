const siteUrl = "https://slopdeath.dev";
const repoUrl = "https://github.com/slopdeath/slopdeath";
const apiUrl = "https://api.github.com/repos/slopdeath/slopdeath";

export const siteConfig = {
  name: "Slopdeath",
  owner: "slopdeath",
  headline: "Stop shipping text that reads like ChatGPT.",
  description:
    "Paste a stiff AI draft or start from rough notes. Slopdeath strips out the clichés, matches your voice, and locks every number, date, and quote so nothing gets made up.",
  links: {
    website: siteUrl,
    github: repoUrl,
    issues: `${repoUrl}/issues`,
    discussions: `${repoUrl}/discussions`,
    releases: `${repoUrl}/releases/latest`,
    license: `${repoUrl}/blob/master/LICENSE`,
    changelog: `${repoUrl}/blob/master/CHANGELOG.md`,
    contributing: `${repoUrl}/blob/master/CONTRIBUTING.md`,
    githubApi: `${apiUrl}/releases?per_page=10`,
  },
};

export type SiteConfig = typeof siteConfig;
