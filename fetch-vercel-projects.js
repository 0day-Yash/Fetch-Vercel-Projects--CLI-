#!/usr/bin/env node

/**
 * Vercel Projects & Domains Fetcher
 * 
 * This script fetches all your Vercel projects along with their descriptions
 * and attached domains using the Vercel REST API.
 * 
 * Setup:
 * 1. Create an access token at: https://vercel.com/account/tokens
 * 2. Set the VERCEL_TOKEN environment variable or replace TOKEN below
 * 3. Run: node fetch-vercel-projects.js
 */

const VERCEL_TOKEN = process.env.VERCEL_TOKEN || 'YOUR_TOKEN_HERE';
const VERCEL_API = 'https://api.vercel.com';

async function fetchVercelAPI(endpoint) {
  const response = await fetch(`${VERCEL_API}${endpoint}`, {
    headers: {
      'Authorization': `Bearer ${VERCEL_TOKEN}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

async function getAllProjects() {
  console.log('📦 Fetching all projects...\n');
  
  const data = await fetchVercelAPI('/v9/projects');
  return data.projects;
}

async function getProjectDomains(projectId) {
  try {
    const data = await fetchVercelAPI(`/v9/projects/${projectId}/domains`);
    return data.domains || [];
  } catch (error) {
    console.error(`  ⚠️  Error fetching domains for ${projectId}:`, error.message);
    return [];
  }
}

async function main() {
  try {
    // Validate token
    if (VERCEL_TOKEN === 'YOUR_TOKEN_HERE' || !VERCEL_TOKEN) {
      console.error('❌ Please set your VERCEL_TOKEN environment variable or update the script.');
      console.error('   Get your token at: https://vercel.com/account/tokens\n');
      process.exit(1);
    }

    // Fetch all projects
    const projects = await getAllProjects();
    console.log(`Found ${projects.length} projects\n`);
    console.log('='.repeat(80));

    // Fetch domains for each project
    const results = [];
    
    for (const project of projects) {
      console.log(`\n📁 Project: ${project.name}`);
      console.log(`   ID: ${project.id}`);
      
      if (project.description) {
        console.log(`   Description: ${project.description}`);
      }
      
      console.log(`   Framework: ${project.framework || 'Not specified'}`);
      console.log(`   Created: ${new Date(project.createdAt).toLocaleDateString()}`);
      
      // Fetch domains
      const domains = await getProjectDomains(project.id);
      
      if (domains.length > 0) {
        console.log(`   Domains (${domains.length}):`);
        domains.forEach(domain => {
          console.log(`     • ${domain.name} ${domain.verified ? '✓' : '(unverified)'}`);
        });
      } else {
        console.log(`   Domains: None`);
      }
      
      // Store result
      results.push({
        name: project.name,
        id: project.id,
        description: project.description || '',
        framework: project.framework || 'Not specified',
        createdAt: project.createdAt,
        domains: domains.map(d => ({
          name: d.name,
          verified: d.verified,
          redirect: d.redirect || null
        }))
      });
      
      console.log('-'.repeat(80));
    }

    // Export to JSON
    const outputFile = 'vercel-projects.json';
    const fs = require('fs');
    fs.writeFileSync(outputFile, JSON.stringify(results, null, 2));
    
    console.log(`\n✅ Complete! Data saved to ${outputFile}`);
    console.log(`\n📊 Summary:`);
    console.log(`   Total Projects: ${results.length}`);
    console.log(`   Total Domains: ${results.reduce((sum, p) => sum + p.domains.length, 0)}`);

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

// Run the script
main();