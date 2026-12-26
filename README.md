# My Legami: API

## Description

The My Legami API: provides structured data on Legami collectible products, with an initial focus on the erasable pen range.

It is designed for developers, collectors, and enthusiasts seeking easy access to product metadata.

This API helps you search, filter, and organize products without having to manually manage data from physical collections.

This project is unofficial and is not affiliated with or endorsed by Legami.

All product names, trademarks, and images belong to their respective owners.

## Objectives

- Provide structured and reliable metadata for Legami products.
- Allow developers to retrieve product information programmatically.
- Support collectors in tracking, sorting, and displaying their collections.
- Automate API generation, data validation, and deployment.
- Maintain a centralized and regularly updated product database.

## Tech Stack

![HTML5 badge](https://img.shields.io/badge/HTML5-e34f26?logo=html5&logoColor=white&style=for-the-badge)
![CSS3 badge](https://img.shields.io/badge/CSS3-1572b6?logo=css&logoColor=white&style=for-the-badge)
![Tailwind CSS badge](https://img.shields.io/badge/TAILWIND&nbsp;CSS-06b6d4?logo=tailwindcss&logoColor=white&style=for-the-badge)
![JavaScript badge](https://img.shields.io/badge/JAVASCRIPT-f7df1e?logo=javascript&logoColor=black&style=for-the-badge)
![JSON badge](https://img.shields.io/badge/JSON-000000?logo=json&logoColor=white&style=for-the-badge)

## File Description

| **FILE**            | **DESCRIPTION**                                                                      |
| :-----------------: | ------------------------------------------------------------------------------------ |
| `assets`            | Contains the resources required for the repository.                                  |
| `api`               | Contains the generated API files and endpoint logic.                                 |
| `data`              | Contains the CSV file with Legami product data.                                      |
| `schema`            | Defines the JSON schema used to structure and validate product data.                 |
| `test`              | Contains unit tests and scripts to validate API functionality.                       |
| `build.mjs`         | Script used to generate the API from the CSV data and schema.                        |
| `index.html`        | API documentation landing page.                                                      |
| `script.js`         | Handles API requests and the interactive product demonstration.                      |
| `package.json`      | Defines the Node.js project, dependencies, and scripts.                              |
| `package-lock.json` | Automatically generated file to lock installed NPM dependency versions.              |
| `.github`           | Contains GitHub Actions workflows to automate API generation and testing.            |
| `.gitignore`        | Specifies files and folders to be ignored by Git.                                    |
| `LICENSE`           | Defines the terms and conditions for using, modifying, and distributing the project. |
| `README.md`         | The README file you are currently reading 😉.                                        |

## Installation & Usage

### Installation

1. Clone this repository:
    - Open your preferred Terminal.
    - Navigate to the directory where you want to clone the repository.
    - Run the following command:

```
git clone https://github.com/fchavonet/full_stack-my_legami-api.git
```

2. Open the cloned repository.

3. Install dependencies:

```
npm install
```

4. Run tests to verify the installation:

```
npm run test
```

5. Build the API from the CSV data:

```bash
npm run build
```

> After building, the generated API will be available in the `api/` folder.

### Usage

1. Open `index.html` in a browser to access the API documentation and a basic demonstration.

You can also test the project online by clicking [here](https://fchavonet.github.io/full_stack-my_legami-api/).

<table align="center">
    <tr>
        <th align="center" style="text-align: center;">Desktop view</th>
        <th align="center" style="text-align: center;">Mobile view</th>
    </tr>
    <tr valign="top">
        <td align="center">
            <picture>
                <img width="100%" src="./assets/images/screenshots/desktop_page_screenshot.webp" alt="Desktop Screenshot">
            </picture>
        </td>
        <td align="center">
            <picture>
                <img width="100%" src="./assets/images/screenshots/mobile_page_screenshot.webp" alt="Mobile Screenshot">
            </picture>
        </td>
    </tr>
</table>

## What's Next?

- Complete missing product metadata.
- Improve and standardize product images.
- Keep the database updated with new product releases.
- Extend the database to additional Legami product ranges.
- Develop a dedicated mobile application for collection management.

## Thanks

- I would like to thank all those who participated or helped to carry out this project.
- A big thank you to my friends Pierre and Yoann, always available to test and provide feedback on my projects.

## Author(s)

**Fabien CHAVONET**
- [GitHub](https://github.com/fchavonet)
- [itch.io](https://fchavonet.itch.io/)
- [LinkedIn](https://www.linkedin.com/in/fchavonet/)
- [Portfolio](https://www.fchavonet.dev)
