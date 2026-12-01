import { test } from "node:test";
import assert from "node:assert/strict";
import { extractEmails, isEmail, parsePoint, toDealer } from "./dealers.ts";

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

test("reads a point from Google Maps links and plain coordinates", () => {
  const pin = "https://www.google.com/maps/place/Kharadi,+Pune/@18.5512,73.9331,14z/data=!3m1!4b1!4m6!3m5!1s0x1!8m2!3d18.5515!4d73.9348";
  assert.deepEqual(parsePoint(pin), { lat: 18.5515, lon: 73.9348 }); // the pin, not the view centre
  assert.deepEqual(parsePoint("https://www.google.com/maps/@18.52,73.85,15z"), { lat: 18.52, lon: 73.85 });
  assert.deepEqual(parsePoint("https://maps.google.com/?q=18.5204%2C73.8567"), { lat: 18.5204, lon: 73.8567 });
  assert.deepEqual(parsePoint(" 18.5204, 73.8567 "), { lat: 18.5204, lon: 73.8567 });
  assert.equal(parsePoint("Kharadi, Pune"), null);
  assert.equal(parsePoint("95.1, 73.8"), null);
});