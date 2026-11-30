import { test } from "node:test";
import assert from "node:assert/strict";
import { extractEmails, isEmail, toDealer } from "./dealers.ts";

test("extracts published emails, same domain first, junk dropped", () => {
  const html = `<a href="mailto:Sales@ShreeMotors.in">Mail</a> logo@2x.png sentry@abc.sentry.io
    info&#64;shreemotors.in other@gmail.com image@site.png noreply@shreemotors.in`;
  assert.deepEqual(extractEmails(html, "www.shreemotors.in"), ["sales@shreemotors.in", "info@shreemotors.in", "other@gmail.com"]);
});

test("maps an OSM element to a dealer", () => {
  const d = toDealer({ type: "node", id: 42, lat: 18.5, lon: 73.8, tags: { name: "Automart", phone: "+91 98 ; +91 99", "contact:email": "Hi@Automart.in", "addr:suburb": "Kharadi" } }, "Pune");
  assert.equal(d.osm_id, "node/42");
  assert.equal(d.phone, "+91 98");
  assert.equal(d.email, "hi@automart.in");
  assert.equal(d.email_source, "osm");
  assert.equal(d.address, "Kharadi");
});

test("unnamed shops and bad emails are skipped", () => {
  assert.equal(toDealer({ type: "node", id: 1, tags: { shop: "car" } }, "Pune"), null);
  assert.equal(toDealer({ type: "node", id: 2, tags: { name: "X", email: "not an email" } }, "Pune").email, null);
  assert.ok(!isEmail("a@b"));
});
