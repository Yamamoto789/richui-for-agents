import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {waitForPages} from '../integrations/pages-artifact.mjs';
import {tag} from '../integrations/release-assets.mjs';

const ci=readFileSync('.github/workflows/test.yml','utf8');
const pages=readFileSync('.github/workflows/pages.yml','utf8');

test('only tested main pushes can request the shared demo deployment',()=>{
  const check=ci.split('\n  demo-check:')[1];
  assert.match(check,/needs: ci-ok\s+if: github.event_name == 'push' && github.ref == 'refs\/heads\/main' && github.repository == 'Yamamoto789\/richui-for-agents'/);
  assert.match(check,/github.event.before[\s\S]*demo-update.sh[\s\S]*needs: demo-check\s+if: needs.demo-check.outputs.tag != ''/);
  assert.match(check,/uses: .\/\.github\/workflows\/pages.yml[\s\S]*tag: .*needs.demo-check.outputs.tag[\s\S]*operation: demo/);
  assert.doesNotMatch(check+pages,/contents: write|actions: write|stage-npm|npm publish|gh release edit/);
  assert.match(pages,/pages-artifact.mjs[\s\S]*commits\/main[\s\S]*releases\/latest[\s\S]*deploy-pages@[\da-f]{40}[\s\S]*release-assets.mjs downloaded demo/);
  for(const page of ['agent.html','viewer.html']){
    assert.ok(readFileSync(page,'utf8').includes('<meta name="generator" content="RichUI '+tag.slice(1)+'">'));
  }
});

test('demo gate checks the full pushed range, tag, tested head and diff errors',{skip:process.platform==='win32'},()=>{
  const sha='a'.repeat(40),before='b'.repeat(40);
  const run=(diff,latest=tag,main=sha)=>execFileSync('bash',['-c',`
    git(){
      [[ "$*" == "diff --quiet $BEFORE $GITHUB_SHA -- agent.html viewer.html" ]] || exit 90
      return "$DIFF"
    }
    gh(){
      case "$2" in
        repos/owner/repo/commits/main) echo "$MAIN" ;;
        repos/owner/repo/releases/latest) echo "$LATEST" ;;
        *) exit 91 ;;
      esac
    }
    source integrations/demo-update.sh
  `],{encoding:'utf8',env:{PATH:process.env.PATH,DIFF:String(diff),MAIN:main,LATEST:latest,
    BEFORE:before,GITHUB_REPOSITORY:'owner/repo',GITHUB_SHA:sha,GITHUB_OUTPUT:'/dev/stdout'}});
  assert.equal(run(1),'tag='+tag+'\n');
  assert.equal(run(0),'');
  assert.equal(run(1,'v0.1.0'),'');
  assert.equal(run(1,tag,before),'');
  assert.throws(()=>run(128),{status:128});
});

test('the CI probe and the actual deployment cannot share a receipt',async()=>{
  const name='richui-probe-42-1';
  assert.equal(ci.match(/richui-probe-/g).length,2);
  const env={GITHUB_JOB:'test',GITHUB_RUN_ID:'42',GITHUB_RUN_ATTEMPT:'1',GH_TOKEN:'example',
    GITHUB_REPOSITORY:'owner/repo',ARTIFACT_ID:'1',PAGES_NAME:name};
  assert.equal(await waitForPages(env,async()=>Response.json({total_count:1,artifacts:[{name,id:1,size_in_bytes:1,expired:false}]})),'1');
  await assert.rejects(waitForPages({...env,GITHUB_JOB:'deploy'},assert.fail),/Invalid/);
  await assert.rejects(waitForPages({...env,PAGES_NAME:'richui-pages-42-1'},assert.fail),/Invalid/);
});
