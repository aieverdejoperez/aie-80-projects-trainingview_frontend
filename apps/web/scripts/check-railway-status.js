/**
 * check-railway-status.js — Consultar el estado de despliegue de los servicios en Railway de forma token-eficiente.
 * Ejecutar con: npm run railway:status o node scripts/check-railway-status.js
 */

const token = '37facbb0-8c6c-4ae0-944d-c1ab8659835d';
const projectId = 'b05b0501-4f17-430a-8d81-2d98753ef1cf';
const environmentId = 'dac362f6-e748-454c-ac18-166f23bae6f6';

const query = `
query getDeployments($projectId: String!, $environmentId: String!) {
  deployments(input: { projectId: $projectId, environmentId: $environmentId }) {
    edges {
      node {
        id
        status
        staticUrl
        createdAt
        serviceId
        meta
      }
    }
  }
}
`;

async function main() {
  try {
    const res = await fetch('https://backboard.railway.com/graphql/v2', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Project-Access-Token': token,
      },
      body: JSON.stringify({
        query,
        variables: { projectId, environmentId },
      }),
    });
    const data = await res.json();
    if (data.errors) {
      console.error('API Errors:', JSON.stringify(data.errors, null, 2));
      process.exit(1);
    }
    const deployments = data.data.deployments.edges.map((e) => e.node);

    const serviceNames = {
      '0097f8b3-d35e-4b56-89b9-a275008c1fa4': 'beta-backoffice',
      '01644cd6-e78e-4189-8ef8-4bb1dc0dc57b': 'beta-siku',
      '1688829a-4585-4f06-bbef-9b929a3f528f': 'anonfy-editor',
      '268723b9-adfd-4078-9400-076b73517b79': 'viejo',
      '26d04562-ab70-4c87-90bb-c52a7017c2ea': 'backoffice',
      '5cafabed-47ff-48e4-a64c-e21b0b182925': 'beta-app-api',
      '627b59a1-96fc-4c49-ad61-996c97059901': 'app-api',
      '6ce0429b-c87b-478a-ae93-5a1b7f85887c': 'beta-backoffice-api',
      'd75f99c7-2793-44df-85ed-83947b1af011': 'Postgres-ypd-',
      'd761e6d8-3432-48dc-b616-89ac07d3e447': 'Postgres-PKa9',
      'd7e8be2f-a61e-4dec-b9ec-1d9147aabf65': 'Postgres',
      'f922e994-f17b-4c6a-acdb-9a4caf47cf02': 'beta',
      'ff338db4-debd-4a10-ae7a-76a2867812aa': 'frontend',
      'ffc5fc48-963b-4e1b-903d-edfce6276eac': 'backoffice-api',
    };

    const latestByService = {};
    for (const dep of deployments) {
      const serviceName = serviceNames[dep.serviceId] || dep.serviceId;
      const existing = latestByService[serviceName];
      if (!existing || new Date(dep.createdAt) > new Date(existing.createdAt)) {
        latestByService[serviceName] = dep;
      }
    }

    console.log(`=== LATEST STATUS FOR ALL RAILWAY SERVICES ===\n`);
    for (const [name, dep] of Object.entries(latestByService)) {
      const date = new Date(dep.createdAt).toLocaleString('es-ES');
      console.log(`[${name}] Status: ${dep.status} | Updated: ${date}`);
      if (dep.staticUrl) console.log(`  URL: https://${dep.staticUrl}`);
      if (dep.meta) {
        const commitAuthor = dep.meta.commitAuthor || dep.meta.author;
        const commitMessage = dep.meta.commitMessage || dep.meta.message;
        if (commitAuthor) console.log(`  Commit Author: ${commitAuthor}`);
        if (commitMessage) console.log(`  Commit Message: ${commitMessage.split('\n')[0]}`);
      }
      console.log('----------------------------------------------------');
    }
  } catch (err) {
    console.error('Error fetching Railway status:', err);
    process.exit(1);
  }
}

main();
