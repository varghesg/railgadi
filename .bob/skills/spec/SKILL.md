---
name: spec
description: Create a feature spec file and branch from a short idea
metadata:
  user-invocable: true
  disable-model-invocation: true
  argument-hint: <short feature description>
---

You are helping to spin up a new feature spec for this application, from a short idea provided by the user. The idea is the text the user typed after `/spec`. Always adhere to any rules or requirements set out in `.bob/rules/` and any `AGENTS.md` files when responding.

## High level behavior

Your job will be to turn the user's idea into:

- A human friendly feature title (e.g. New Heist Form)
- A safe git branch name not already taken (e.g. bob/feature/new-heist-form)
- A detailed markdown spec file under the `_specs/` directory

Then save the spec file to disk and print a short summary of what you did.

## Step 1. Check the current branch

Run `git status`. Abort this entire process if there are any uncommitted, unstaged, or untracked files in the working directory. Tell the user to commit or stash changes before proceeding, and DO NOT GO ANY FURTHER.

## Step 2. Parse the user's idea

From the user's idea, extract:

1. `feature_title`  
   - A short, human readable title in Title Case.  
   - Example: "Card Component for Dashboard Stats".

2. `feature_slug`  
   - A git safe slug.  
   - Rules:  
     - Lowercase 
     - Kebab-case 
     - Only `a-z`, `0-9` and `-`  
     - Replace spaces and punctuation with `-`  
     - Collapse multiple `-` into one  
     - Trim `-` from start and end  
     - Maximum length 40 characters  
   - Example: `card-component` or `card-component-dashboard`.

3. `branch_name`
   - Format: `bob/feature/<feature_slug>`
   - Example: `bob/feature/card-component`.

If you cannot infer a sensible `feature_title` and `feature_slug`, ask the user to clarify instead of guessing.

## Step 3. Switch to a new Git branch

Before making any content, run `git switch -c <branch_name>`. If the branch name is already taken, then append a version number to it: e.g. `bob/feature/card-component-01`

## Step 4. Draft the spec content

Read `_specs/template.md` and create a markdown spec document that Plan mode can use directly. Save it as `_specs/<feature_slug>.md`. Use the exact structure defined in the template, and set its `branch:` line to the branch you created. Do not add technical implementation details such as code examples.

## Step 5. Final output to the user

After the file is saved, respond to the user with a short summary in this exact format:

Branch: <branch_name>
Spec file: _specs/<feature_slug>.md
Title: <feature_title>

Do not repeat the full spec in the chat output unless the user explicitly asks to see it. The main goal is to save the spec file and report where it lives and what branch name to use.
