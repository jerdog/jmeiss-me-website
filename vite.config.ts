import { defineConfig, type Plugin } from "vite";
import { parse as parseYaml } from "yaml";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { staticAssetsAdapter } from "@vinext/cloudflare/cache/static-assets-adapter";
import { imagesOptimizer } from "@vinext/cloudflare/images/images-optimizer";

/**
 * Replaces the webpack `yaml-loader` rule in next.config.ts (vinext ignores webpack
 * loaders). `content/*.ts` import `./data/*.yaml` and validate the parsed object.
 */
function yamlPlugin(): Plugin {
  return {
    name: "jmeiss-yaml",
    transform(code, id) {
      if (!/\.ya?ml$/.test(id.split("?")[0])) return null;
      return { code: `export default ${JSON.stringify(parseYaml(code))};`, map: null };
    },
  };
}

export default defineConfig({
  plugins: [
    yamlPlugin(),
    // vinext auto-injects @mdx-js/rollup with plugins from next.config
    vinext({
      cache: { cdn: staticAssetsAdapter() },
      prerender: { routes: "*" },
      images: { optimizer: imagesOptimizer() },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
