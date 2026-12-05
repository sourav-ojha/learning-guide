---
domain: networking
type: case-study
title: "AWS us-east-1, October 2025: an empty DNS record for DynamoDB"
summary: A race between two DNS Enactors left the DynamoDB regional endpoint with an empty DNS record that the automation could not repair, so services in us-east-1 lost DynamoDB and then suffered knock-on EC2 and load balancer failures.
topics: [dns, dns-operations, load-balancing, timeouts-retries]
organization: Amazon Web Services
kind: incident
event_date: 2025-10-19
updated: 2026-12-04
references:
  - id: aws-postevent
    title: "Summary of the Amazon DynamoDB Service Disruption in the Northern Virginia (US-EAST-1) Region"
    url: https://aws.amazon.com/message/101925/
    org: Amazon Web Services
    accessed: 2026-12-04
    kind: official-docs
    anchors:
      - quote: "a latent race condition in the DynamoDB DNS management system that resulted in an incorrect empty DNS record"
        supports: "The root cause was a race condition that left the regional endpoint with an empty DNS record"
      - quote: "was stale by this time due to the unusually high delays in Enactor processing"
        supports: "The one-time freshness check of the delayed Enactor no longer protected against overwriting a newer plan"
      - quote: "all IP addresses for the regional endpoint were immediately removed"
        supports: "Deleting the overwritten plan removed every IP address from the regional endpoint"
      - quote: "the system was left in an inconsistent state that prevented subsequent plan updates from being applied by any DNS Enactors"
        supports: "No DNS Enactor could apply later plan updates"
      - quote: "This situation ultimately required manual operator intervention to correct."
        supports: "The automation could not repair the state, which required manual operator intervention"
      - quote: "Customers were able to resolve the DynamoDB endpoint and establish successful connections as cached DNS records expired between 2:25 AM and 2:40 AM"
        supports: "Clients recovered only as cached records expired, after DNS had been restored"
      - quote: "This caused NLB nodes and backend targets to be removed from DNS, only to be returned to service when the next health check succeeded."
        supports: "Flapping NLB health checks repeatedly removed and re-added healthy nodes in DNS"
---

This case study rests on a single source, AWS's own post-event summary [@aws-postevent]. It states no author or publication date. Everything below is what that summary says unless a sentence is marked as inference. Where the summary is silent, this document says so.

## Context

AWS says many of its largest services rely heavily on [DNS](topic:dns) for scale, fault isolation, recovery, low latency and locality. Services such as DynamoDB keep hundreds of thousands of DNS records to run a large and varied fleet of load balancers in each Region [@aws-postevent].

Automation updates these records often. It adds capacity as it becomes available, handles hardware failures and spreads traffic across the fleet [@aws-postevent]. The same automation maintains the public regional endpoint (`dynamodb.us-east-1.amazonaws.com`) and further endpoints: a FIPS endpoint, an IPv6 endpoint and account-specific endpoints [@aws-postevent].

The automation has two independent parts [@aws-postevent]:

- The **DNS Planner** watches load balancer health and capacity. It periodically builds a plan for each endpoint, made of a set of load balancers and weights. It produces one regional plan, because that simplifies capacity management when capacity is shared across endpoints.
- The **DNS Enactor** applies plans by changing records in Amazon Route 53. It is designed with minimal dependencies so it can help recovery in any scenario. Three instances run redundantly and independently, one in each of three Availability Zones. Each tries to replace the current plan with a newer one in a Route 53 transaction, which keeps each endpoint on a consistent plan even when several Enactors act at once.

## What happened

The event ran from 11:48 PM PDT on 19 October 2025 to 2:20 PM PDT on 20 October. AWS describes three periods of customer impact [@aws-postevent]:

1. 11:48 PM to 2:40 AM: increased DynamoDB API error rates.
2. 2:25 AM to 10:36 AM: new EC2 instance launches failed. Launches then began to succeed, but some new instances had connectivity problems until 1:50 PM.
3. 5:30 AM to 2:09 PM: increased connection errors on some Network Load Balancers (NLB).

The DynamoDB timeline, as AWS gives it [@aws-postevent]:

| Time (PDT) | Event |
|---|---|
| 11:48 PM, 19 Oct | All systems using the public regional endpoint start failing DNS resolution and cannot connect, including internal AWS services |
| 12:38 AM, 20 Oct | Engineers identify DynamoDB's DNS state as the source |
| 1:15 AM | Temporary mitigations let some internal services reach DynamoDB and repair key internal tooling |
| 2:25 AM | All DNS information restored |
| 2:25 to 2:40 AM | Cached DNS records expire; customers resolve the endpoint and connect |

Customers using DynamoDB global tables could still connect to and use replicas in other Regions. They saw long replication lag to and from the us-east-1 replicas, which were caught up by 2:32 AM [@aws-postevent].

## System behavior

### The race

AWS describes an unlikely interaction between two DNS Enactors [@aws-postevent]:

1. Before applying a plan, an Enactor checks once that its plan is newer than the one previously applied. If another Enactor blocks one of its transactions, it retries that endpoint until the plan is applied everywhere.
2. Just before the event, one Enactor met unusually high delays and retried on several endpoints. It worked through them slowly.
3. Meanwhile the Planner kept producing newer plans, and a second Enactor applied one of them to all endpoints quickly.
4. The second Enactor then started plan clean-up, which deletes plans much older than the one it just applied.
5. At the same moment the delayed Enactor applied its much older plan to the regional endpoint, overwriting the newer one. Its start-of-run freshness check was stale by then [@aws-postevent].
6. The clean-up then deleted that older plan, as it was many generations older than the plan the second Enactor had applied. Deleting it removed every IP address for the regional endpoint at once [@aws-postevent].

The result was an incorrect, empty DNS record for the regional endpoint [@aws-postevent]. The summary does not say how resolvers reported it, for example whether they returned an empty answer or a name-not-found response.

### Why the automation could not fix it

Deleting the active plan left the system in an inconsistent state in which no Enactor could apply later plan updates. AWS says this took manual operator intervention [@aws-postevent].

### Dependencies that spread the failure

AWS lists many services that depend on DynamoDB, and the failure reached them directly or through other services [@aws-postevent]:

- **EC2.** The DropletWorkflow Manager (DWFM) keeps a lease on each physical server ("droplet"). Each DWFM host must complete a state check with every droplet it manages every few minutes, and that check depends on DynamoDB. The checks failed from 11:48 PM, and leases slowly timed out. A droplet without an active lease is not a candidate for new launches. After DynamoDB recovered at 2:25 AM, while DWFM was re-establishing leases, new launches failed with either "request limit exceeded" or "insufficient capacity" errors. Running instances were not affected [@aws-postevent].
- **Lease recovery.** When DynamoDB came back at 2:25 AM, DWFM tried to re-establish leases on all droplets. It took so long that leases timed out before the work finished, and more work was queued to retry. AWS calls this congestive collapse and notes there was no established recovery procedure [@aws-postevent].
- **Network Manager.** Network propagation for new instances had been delayed, so a large backlog built up. From 6:21 AM propagation latency rose, and new instances could launch but lacked connectivity [@aws-postevent].
- **Network Load Balancer.** The health check subsystem brought new instances into service before their network state had propagated. Health checks failed even though nodes and targets were healthy, and they alternated between failing and passing. That removed nodes from DNS and returned them at the next success [@aws-postevent]. The flapping loaded the health check subsystem, delayed checks and triggered automatic AZ DNS failover. For multi-AZ load balancers this removed capacity, and applications saw connection errors if the remaining capacity could not carry their load [@aws-postevent].

AWS also lists impact on Lambda, ECS, EKS, Fargate, Amazon Connect, STS, IAM sign-in, Redshift and the Support Center [@aws-postevent].

## Root cause

AWS states the root cause as a latent race condition in the DynamoDB DNS management system. It produced an incorrect, empty DNS record for the regional endpoint, and the automation failed to repair it [@aws-postevent]. In AWS's narrative, the one-time freshness check at the start of plan application had gone stale because of the Enactor's unusually high delays, and the clean-up then deleted the plan it had been overwritten with [@aws-postevent].

The summary does not say why the one Enactor was delayed so much, and it does not say how long the plans stayed in flight.

## Resolution

AWS's account of how each problem was resolved [@aws-postevent]:

- **DynamoDB DNS.** Engineers found the DNS state at 12:38 AM, applied temporary mitigations by 1:15 AM that partly restored internal use, and restored all DNS information by 2:25 AM. Customers recovered as cached records expired, by 2:40 AM.
- **DWFM.** At 4:14 AM engineers throttled incoming work and selectively restarted DWFM hosts. This cleared the queues and let leases be established, and by 5:28 AM all droplets had leases.
- **Network Manager.** Engineers reduced load on it, and propagation times were normal by 10:36 AM.
- **Throttles.** Request throttles added to protect EC2 subsystems were relaxed from 11:23 AM, and all EC2 APIs and launches were normal at 1:50 PM.
- **NLB.** At 9:36 AM engineers disabled automatic health check failover, which brought all healthy nodes and targets back into service. They re-enabled it at 2:09 PM after EC2 recovered.

## Lessons from the source

The changes AWS announced [@aws-postevent]:

- It has disabled the DynamoDB DNS Planner and DNS Enactor automation worldwide. Before re-enabling it, AWS will fix the race condition and add protections against applying incorrect DNS plans.
- For NLB, it is adding a velocity control that limits how much capacity a single NLB can remove when health check failures cause AZ failover.
- For EC2, it is building a test suite that exercises the DWFM recovery workflow, to catch future regressions. It will also improve throttling in EC2 data propagation, so that incoming work is rate limited by the size of the waiting queue.

## Applying it

This section is interpretation; incident facts come only from the summary above.

- **An empty answer is its own failure mode.** Here the endpoint's record was empty (AWS's wording), and clients got DNS failures and could not connect [@aws-postevent]. The summary does not say how resolvers reported it. Alerting on resolution failure alone may miss an empty-answer case in your own systems. A synthetic check of your own critical endpoints, run from outside your own infrastructure, should assert that the answer contains addresses. See [DNS operations](topic:dns-operations).
- **Make DNS automation refuse to publish a dangerous result.** The race let an old plan overwrite a newer one, and clean-up then deleted the active plan. The write-up does not say what guards the final write; the general rule is to re-validate freshness at the moment of the write, not only at the start of a long run, and to refuse to publish or delete down to zero addresses without an override. AWS's own stated fix is to add protections against applying incorrect plans [@aws-postevent].
- **Keep a manual path for the automation's own failure.** The automation was built for resilience, yet it could not recover from the state it created [@aws-postevent]. Know who can edit records by hand and whether that path works when the usual tooling is down.
- **Cached DNS records stretch recovery in both directions.** Customers recovered as caches expired after the fix [@aws-postevent]. The write-up gives no TTL. In your own systems, know the TTL and how long resolvers and application caches keep a failed or empty answer; your recovery time includes that wait.
- **A regional endpoint is a shared dependency.** Many AWS services depended on DynamoDB in us-east-1, and a failure spread through EC2 and then NLB [@aws-postevent]. Trace what your service needs at runtime, including control-plane calls, and decide what degrades gracefully.
- **Recovery can be the second outage.** DWFM collapsed when lease re-establishment took longer than lease timeouts and retry work kept queuing [@aws-postevent]. Clients and internal components should bound [retries](topic:timeouts-retries), use backoff and jitter, and let queued work age out rather than pile up.
- **Health checks can amplify.** NLB's health checking subsystem brought new instances into service before their network state had propagated, so checks failed on healthy nodes and removed them from DNS, and the flapping degraded the checker itself [@aws-postevent]. For any [load balancing](topic:load-balancing) design, ask what a health check measures when a dependency is slow, and cap how much capacity automatic failover can remove at once.
