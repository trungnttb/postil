# Releasing

[Tiếng Việt](_vi/release.md)

The first version is uploaded by hand, because the store API cannot create an item. Later versions are published by pushing a tag.

## First version

1. Make the repository public. The store form links to the privacy policy in it.
2. Run `npm run package`. The ZIP is in `release/`.
3. Register at the [developer dashboard](https://chrome.google.com/webstore/devconsole): accept the terms, pay the one-time fee, verify the contact email, turn on 2-step verification, and declare whether you are a trader. The account's email cannot be changed later.
4. Press **New item** and upload the ZIP.
5. **Store listing:** paste the description of each language from `store/listing`. Name and summary come from the package. Category: Developer Tools. Upload from `store/images`: the five screenshots, `promo-small.png` and `promo-marquee.png`. The Vietnamese listing has its own screenshots, the other languages use the English ones. Write the descriptions in sentences: a line that only lists product names, such as every supported diagram kind, is rejected as keyword spam.
6. **Privacy:** answer with the texts in `store/form.md`. Privacy policy address: `https://github.com/trungnttb/postil/blob/main/docs/privacy.md`
7. **Distribution:** public, all regions. **Test instructions:** paste the notes for the reviewer from `store/form.md`.
8. Submit for review. Most reviews take a few days, some a few weeks. New developers and access to many sites make them longer.

## Microsoft Edge

Edge takes the same ZIP. Registration is free. Later versions are uploaded by hand too.

1. Register at [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge) with a personal Microsoft account. Country and account type (individual or company) cannot be changed later.
2. Press **Create new extension** and upload the ZIP.
3. **Availability:** public, all markets.
4. **Properties:** category Developer tools. Website: `https://github.com/trungnttb/postil`. Support contact: `https://github.com/trungnttb/postil/issues`
5. **Privacy:** the texts in `store/form.md` and the same privacy policy address as above.
6. **Store listings:** paste each description from `store/listing` and upload `logo-300.png`, the two promo tiles and the screenshots from `store/images`. **Duplicate** under an image copies it to the other languages. Search terms are optional.
7. Press **Publish**, paste the notes for the reviewer into **Notes for certification**, and press **Publish** again. Certification takes up to seven business days.

Edge rejects a name or description that mentions Chrome, so the listings say "the browser".

## Automatic publishing, set up once

The workflow signs in to Google without a stored key: GitHub proves which repository is running, and Google returns a token that lasts an hour at most.

In [Google Cloud](https://console.cloud.google.com), create a project, then run these commands in Cloud Shell. Replace `PROJECT_ID` in the first one.

```bash
gcloud config set project PROJECT_ID
```

```bash
gcloud services enable chromewebstore.googleapis.com iam.googleapis.com cloudresourcemanager.googleapis.com iamcredentials.googleapis.com sts.googleapis.com
```

```bash
gcloud iam service-accounts create postil-store
```

```bash
gcloud iam workload-identity-pools create github --location=global
```

```bash
gcloud iam workload-identity-pools providers create-oidc postil --location=global --workload-identity-pool=github --issuer-uri=https://token.actions.githubusercontent.com --attribute-mapping=google.subject=assertion.sub,attribute.repository=assertion.repository --attribute-condition="assertion.repository=='trungnttb/postil' && assertion.environment=='chrome-web-store'"
```

```bash
gcloud iam service-accounts add-iam-policy-binding "postil-store@$(gcloud config get project).iam.gserviceaccount.com" --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/projects/$(gcloud projects describe "$(gcloud config get project)" --format='value(projectNumber)')/locations/global/workloadIdentityPools/github/attribute.repository/trungnttb/postil"
```

Then:

1. In the developer dashboard, open **Account** and add the service account's email.
2. On GitHub, open **Settings → Environments** and create `chrome-web-store`. Allow only tags matching `v*`, and add yourself as a required reviewer if every publication should wait for your approval.
3. On GitHub, open **Settings → Secrets and variables → Actions → Variables** and add:

| Variable | Value |
|---|---|
| `CWS_ITEM_ID` | The extension's 32-letter ID |
| `CWS_PUBLISHER_ID` | Dashboard → Publisher → Settings |
| `GCP_SERVICE_ACCOUNT` | `postil-store@PROJECT_ID.iam.gserviceaccount.com` |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github/providers/postil` |

None of these is a secret. Until `CWS_ITEM_ID` is set, the store step is skipped and a tag only makes a GitHub release.

## Every later version

1. Raise the version: `npm version minor` (or `patch`). It commits and creates the tag.
2. Push both: `git push --follow-tags`.

The workflow runs all tests, makes a GitHub release with the ZIP, uploads the same ZIP to the store and submits it for review. It goes live when Google approves it.

If a version asks for a new permission, update `store/form.md` and the dashboard's Privacy tab before pushing the tag. Chrome turns the extension off for existing users until they accept a permission that shows a new warning.
