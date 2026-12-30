import { markdownProcessor } from "@/lib/md";
import type { Endpoints } from "@octokit/types";
import { cacheLife } from "next/cache";

export type ReposData =
	Endpoints["GET /users/{username}/repos"]["response"]["data"];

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

		const repos: ReposData = [...reposRes, ...ovrRes];

		// sort by most recent first
		repos.sort(
			(a, b) =>
				new Date(String(b["created_at"])).valueOf() -
				new Date(String(a["created_at"])).valueOf(),
		);

		const projectNames = [
			"drab",
			"typo",
			"uico",
			"domco",
			"ovr",
			"plought",
			"rai",
		];

		return repos.filter((repo) => projectNames.includes(repo.name));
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
