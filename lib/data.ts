import { markdownProcessor } from "@/lib/md";
import type { Endpoints } from "@octokit/types";
import { cacheLife } from "next/cache";

type Repo =
	Endpoints["GET /users/{username}/repos"]["response"]["data"][number];

export type Project = Pick<
	Repo,
	| "name"
	| "description"
	| "homepage"
	| "created_at"
	| "pushed_at"
	| "stargazers_count"
> &
	// omitted when the repo is private
	Partial<Pick<Repo, "html_url" | "full_name">>;

/** Projects with private repos, these aren't returned from the GitHub API. */
const privateProjects: Project[] = [
	{
		name: "weeknights",
		description: "Recipe book and meal planner",
		homepage: "https://weeknights.org",
		created_at: "2026-10-15T18:03:33Z",
		pushed_at: "2026-12-30T19:34:28Z",
		stargazers_count: 0,
	},
];

export async function fetchRepos() {
	"use cache";
	cacheLife("hours");

	try {
		const [reposRes, ovrRes] = await Promise.all([
			fetch("https://api.github.com/users/rossrobino/repos").then((r) =>
				r.json(),
			),
			fetch("https://api.github.com/users/ovrjs/repos").then((r) => r.json()),
		]);

		const repos: Repo[] = [...reposRes, ...ovrRes];

		const projectNames = [
			"drab",
			"typo",
			"uico",
			"domco",
			"ovr",
			"plought",
			"rai",
		];

		const projects: Project[] = [
			...repos.filter((repo) => projectNames.includes(repo.name)),
			...privateProjects,
		];

		// sort by most recent first
		return projects.sort(
			(a, b) =>
				new Date(String(b["created_at"])).valueOf() -
				new Date(String(a["created_at"])).valueOf(),
		);
	} catch (error) {
		console.error(error);
		return [];
	}
}

export async function fetchReadme() {
	"use cache";
	cacheLife("hours");

	try {
		const res = await fetch(
			"https://raw.githubusercontent.com/rossrobino/rossrobino/main/README.md",
		);

		let readme = await res.text();

		// remove h1
		readme = readme.split("\n").slice(2).join("\n");

		return (await markdownProcessor.process(readme)).html;
	} catch (error) {
		console.error(error);

		if (error instanceof Error) {
			return error.message;
		}

		return "Unknown error occurred.";
	}
}
