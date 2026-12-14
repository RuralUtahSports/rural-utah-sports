#!/usr/bin/env bash
set -euo pipefail
project=$(gcloud config get-value project)
[[ -n "$project" && "$project" != "(unset)" ]] || exit 1
number=$(gcloud projects describe "$project" --format='value(projectNumber)')
echo "Configure RUS in $project ($number)"
read -rp 'Type the project ID to authorize: ' answer
[[ "$answer" == "$project" ]] || exit 1
gcloud services enable sheets.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com
pool=rus-stats-pilot
account="rus-basketball-pilot@$project.iam.gserviceaccount.com"
gcloud iam service-accounts create rus-basketball-pilot
gcloud iam workload-identity-pools create "$pool" --location=global
gcloud iam workload-identity-pools providers create-oidc github --location=global --workload-identity-pool="$pool" \
 --issuer-uri=https://token.actions.githubusercontent.com \
 --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
 --attribute-condition="assertion.repository_id=='1331285971' && assertion.repository=='RuralUtahSports/rural-utah-sports' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='RuralUtahSports/rural-utah-sports/.github/workflows/basketball-pilot-daily.yml@refs/heads/main' && assertion.event_name in ['schedule','workflow_dispatch']"
base="projects/$number/locations/global/workloadIdentityPools/$pool"
gcloud iam service-accounts add-iam-policy-binding "$account" --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/$base/attribute.repository_id/1331285971"
echo "RUS_STATS_PROVIDER=$base/providers/github"
echo "RUS_STATS_ACCOUNT=$account"
