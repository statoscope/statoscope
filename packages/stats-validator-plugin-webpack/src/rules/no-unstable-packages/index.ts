import { prerelease } from 'semver';
import {
  NormalizedCompilation,
  NormalizedFile,
  NormalizedPackage,
} from '@statoscope/webpack-model/types';
import { WebpackRule } from '../../';
import { ExcludeItem, normalizeExclude } from '../../limits-helpers';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const version = require('../../../package.json');

export type Params = {
  exclude?: Array<string | RegExp | ExcludeItem<'compilation' | 'package'>>;
};

type Result = {
  file: NormalizedFile;
  compilation: NormalizedCompilation;
  packages: NormalizedPackage[];
};

const noUnstablePackages: WebpackRule<Params> = (params, data, api) => {
  api.setRuleDescriptor({
    description: 'Disallow prerelease versions of bundled packages',
    package: {
      author: version.author,
      description: version.description,
      homepage: version.homepage,
      name: version.name,
      version: version.version,
    },
  });

  const query = `
    $input: resolveInputFile();
    $exclude: #.exclude;
    $input.group(<compilations>)
    .({file: value.pick(), compilation: key})
    .exclude({
      exclude: $exclude.[type='compilation'].name,
      get: <compilation.name>,
    })
    .({
      ...$,
      packages: compilation.nodeModules.exclude({
        exclude: $exclude.[type='package'].name,
        get: <name>,
      }),
    })
  `;
  const results = data.query(query, data.files, {
    exclude: params?.exclude?.map((item) => normalizeExclude(item, 'package')) ?? [],
  }) as Result[];

  for (const { file, compilation, packages } of results) {
    for (const pkg of packages) {
      for (const instance of pkg.instances) {
        if (!instance.version || !prerelease(instance.version)) {
          continue;
        }

        api.message(`Package ${pkg.name}@${instance.version} is a prerelease`, {
          filename: file.name,
          compilation: compilation.hash,
          details: [{ type: 'text', content: instance.path }],
          related: [
            { type: 'package', id: pkg.name },
            { type: 'package-instance', id: instance.path },
          ],
        });
      }
    }
  }
};

export default noUnstablePackages;
