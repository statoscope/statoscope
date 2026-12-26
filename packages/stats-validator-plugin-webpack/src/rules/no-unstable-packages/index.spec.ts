import { Storage } from '@statoscope/types/types/validation/api';
import { makeAPI } from '@statoscope/stats-validator/dist/api';
import plugin from '../..';
import statsV5 from '../../../../../test/bundles/v5/simple/stats-prod.json';
import rule, { Params } from './';

function validate(version: string | undefined, params: Params = {}): Storage {
  const stats = JSON.parse(JSON.stringify(statsV5));
  const packages = stats.__statoscope.extensions.find(
    (extension: { descriptor: { name: string } }) =>
      extension.descriptor.name === '@statoscope/stats-extension-package-info',
  ).payload.compilations[0].packages;
  const bar = packages.find((pkg: { name: string }) => pkg.name === 'bar');
  bar.instances[1].info.version = version;
  const prepared = plugin().prepare!([{ name: 'input.json', data: stats }]);
  const api = makeAPI();
  rule(params, prepared, api);
  return api.getStorage();
}

test.each(['2.0.0-alpha', '2.0.0-rc.1+build.2', '2.0.0-0'])(
  'reports the prerelease instance of bar@%s',
  (version) => {
    expect(validate(version)).toEqual([
      expect.objectContaining({
        message: expect.stringContaining('bar@' + version),
        filename: 'input.json',
        related: [
          { type: 'package', id: 'bar' },
          { type: 'package-instance', id: 'simple/node_modules/foo/node_modules/bar' },
        ],
      }),
    ]);
  },
);

test.each(['0.1.0', '2.0.0+build.1', 'unknown', undefined])(
  'skips stable or unavailable version %s',
  (version) => {
    expect(validate(version)).toEqual([]);
  },
);

test('honors package exclusions', () => {
  expect(validate('2.0.0-beta', { exclude: [/^bar$/] })).toEqual([]);
});
