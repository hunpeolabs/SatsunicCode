import {it,expect} from 'vitest';
import {generateOwnedNativePrivateData,writeOwnedNativePrivateData} from './dsa-native-private-generation';
it('generates30 input-only private drivers and independent server-only expected banks without learner execution',async()=>{
  const data=process.env.DSA_NATIVE_PRIVATE_GENERATE==='1'?await writeOwnedNativePrivateData():await generateOwnedNativePrivateData();
  expect(data.programs).toHaveLength(30);expect(data.banks).toHaveLength(30);
  expect(JSON.stringify(data.programs)).not.toContain('"expected"');
  expect(JSON.stringify(data.programs)).not.toContain('"reference"');
});
