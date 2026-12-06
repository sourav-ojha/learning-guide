---
domain: networking
type: case-study
title: "Slack, 4 January 2021: a saturated Transit Gateway and an autoscaler that made things worse"
summary: Packet loss on an AWS Transit Gateway that had not scaled for the first Monday back from holidays slowed Slack's web tier, overloaded its provisioning service, and left Slack unavailable for a time; it was back to degraded service well before AWS's manual capacity increase finished rolling out.
topics: [vpc-fundamentals, load-balancing, timeouts-retries]
organization: Slack
kind: incident
event_date: 2021-01-04
updated: 2026-12-04
references:
  - id: slack-outage
    title: "Slack's Outage on January 4th 2021"
    url: https://slack.engineering/slacks-outage-on-january-4th-2021/
    org: Slack
    author: Laura Nolan
    published: 2021-02-01
    accessed: 2026-12-04
    kind: engineering
    anchors:
      - quote: "Slack has a traffic pattern of mini-peaks at the top of each hour and half hour"
        supports: "Slack's traffic has routine mini-peaks at the top of each hour and half hour"
      - quote: "the mini-peak at 7am PST — combined with the underlying network problems — led to saturation of our web tier"
        supports: "The 7am mini-peak combined with existing network problems to saturate the web tier"
      - quote: "The network problems prior to 7:00am PST meant that the threads were spending more time waiting, which caused CPU utilization to drop."
        supports: "Network waiting lowered CPU utilization"
      - quote: "This drop in CPU utilization initially triggered some automated downscaling."
        supports: "The CPU drop triggered an initial automated downscale"
      - quote: "the most significant one was the Linux open files limit, but we also exceeded an AWS quota limit"
        supports: "Provision-service hit two resource bottlenecks while scaling up"
      - quote: "which balances requests across all instances when many are failing health checks"
        supports: "Load balancer panic mode spread requests across all instances despite failing health checks"
      - quote: "On the first Monday back, client caches are cold and clients pull down more data than usual on their first connection to Slack."
        supports: "The post-holiday traffic surge is larger than a normal Monday because of cold client caches"
      - quote: "our TGWs did not scale fast enough. During the incident, AWS engineers were alerted to our packet drops by their own internal monitoring, and increased our TGW capacity manually"
        supports: "The Transit Gateways did not scale fast enough and AWS raised capacity manually"
---

This case study rests on a single source: Slack's own post-incident write-up [@slack-outage]. It is Slack's account of its systems and of what AWS told it; the post is not AWS's account, and AWS's internal view of the Transit Gateway is not available here. Times in the post are in Pacific time (PST).

## Context

Slack runs its services in separate AWS accounts and in dedicated [Virtual Private Clouds](topic:vpc-fundamentals) (VPCs). The post says this gives more isolation between services and finer control over operator privileges. It began life with everything in a single AWS account [@slack-outage]. AWS Transit Gateways (TGWs) act as hubs linking the VPCs [@slack-outage]. The post describes TGWs as managed by AWS and intended to scale transparently to the customer [@slack-outage].

Slack's traffic has a pattern the post calls unusual. Usage is low over the holidays. On the first Monday back, client caches are cold and clients download more data than usual when they first connect, so Slack goes from its quietest period of the year to one of its biggest days almost overnight [@slack-outage]. Slack says its own serving systems scale quickly to such peaks and had done so after previous holidays [@slack-outage].

There are also smaller regular peaks at the top of each hour and half hour, driven by reminders and automation, much of it external cron jobs. Slack scales its web tier and backends to absorb these [@slack-outage].

The web tier scales on two signals: CPU utilization and utilization of available Apache worker threads [@slack-outage].

## What happened

Times are PST, as given in the post [@slack-outage].

1. During the Americas' morning an external monitoring service paged Slack about rising error rates. Triage showed them worsening, and Slack opened its incident process [@slack-outage].
2. Early in the investigation, Slack's dashboarding and alerting service became unavailable. Responders fell back on internal consoles, status pages, command-line tools, logging, and direct queries to the metrics backends, which still worked but were far less efficient than the dashboards [@slack-outage].
3. Slack rolled back some changes pushed that day; they turned out not to be the cause. Signs of widespread network degradation were escalated to AWS [@slack-outage].
4. At 6:57am, 99% of messages were still being sent successfully, against a usual success rate above 99.999% [@slack-outage].
5. The 7am peak, combined with the existing network problems, saturated the web tier. Packet loss grew as load grew, and Slack became unavailable [@slack-outage].
6. Around then, some instances were marked unhealthy because they could not reach their backends, and automation tried to replace them. Independently, autoscaling reduced the size of the web tier [@slack-outage].
7. Engineers logged into production instances had their SSH sessions cut off as those instances were deprovisioned. Slack disabled downscaling to aid investigation and to preserve capacity [@slack-outage].
8. Between 7:01am and 7:15am, Slack tried to add 1,200 servers to the web tier. The scale-up did not work as intended (see below) [@slack-outage].
9. Provision-service came back into operation around 8:15am and healthy instances began entering service. By about 9:15am the web tier had enough functioning hosts, and Slack was degraded rather than down [@slack-outage].
10. The post says it took an hour to provision enough instances to bring error rates low. By 10:40am a capacity change by AWS had rolled out across all Availability Zones and the network, error rates and latency returned to normal [@slack-outage].

## System behavior

### Why a network problem lowered CPU and then raised thread use

Packet loss made calls from the web tier to its backends much slower, which saturated system resources in the web tier [@slack-outage]. Because the threads spent more time waiting, CPU utilization dropped, which triggered an initial automated downscale. Then thread utilization rose as the web tier waited longer for backends, and that triggered significant automated upscaling [@slack-outage]. Slack's own text calls CPU almost universally a useful scaling metric; here it dropped because threads were waiting on the network [@slack-outage].

Interpretation: this resembles the [timeout and retry](topic:timeouts-retries) problem, where slow responses tie up workers. The post does not describe timeout or retry settings.

### The scale-up that could not complete

Provision-service configures and tests new instances and does housekeeping. It talks to other internal systems and to some AWS APIs, over the same degraded network, so it saw longer connection and response times and used more system resources than normal [@slack-outage]. Provisioning many instances at once under those conditions made it hit two bottlenecks. The most significant was the Linux open files limit; it also exceeded an AWS quota [@slack-outage].

Slack then had many instances that existed but were not fully provisioned and were not serving. These broken instances caused it to hit the autoscaling-group size limits, which are set as multiples of the instance count normally needed for peak traffic [@slack-outage]. Some responders cleared the broken instances while others kept chasing the connectivity problem [@slack-outage].

The dashboards could not be replaced during this period, because new dashboard instances also needed provision-service [@slack-outage].

### Health checks and panic mode

Even after enough hosts existed, Slack's [load balancers](topic:load-balancing) showed a very high rate of health-check failures against web instances because of the network problems. The post says the load balancers have a panic mode that balances requests across all instances when many fail health checks. Together with retries and circuit breaking, this got Slack serving again, slower than normal and with elevated errors [@slack-outage].

The write-up also says more instances than usual were needed during recovery, because the network still was not completely healthy [@slack-outage].

### Why the dashboards failed

Slack tries to keep monitoring independent of its main infrastructure. In this case, the dashboard and alerting services ran in a different VPC from their backend databases, which created a dependency on the Transit Gateways [@slack-outage].

## Root cause

The write-up's stated trigger: AWS engineers found that part of AWS networking infrastructure had become saturated and was dropping packets. One of Slack's Transit Gateways became overloaded because it did not scale fast enough for the post-holiday jump in traffic [@slack-outage]. AWS saw the packet drops through its own internal monitoring and increased TGW capacity manually [@slack-outage].

Several contributing factors are also stated in the post: the web tier saturating under packet loss, the autoscaler downscaling and then upscaling, provision-service hitting its open-files and quota limits, and the monitoring tier depending on the TGW [@slack-outage].

What the post does not say: the size of the TGW's capacity before or after AWS changed it, the packet rate that triggered the drops, or how the TGW's scaling works internally. It also does not say which monitoring signal AWS acted on beyond "internal monitoring". The "managed, scales transparently" description is Slack's wording for how TGWs are intended to behave; it is not a documented AWS guarantee of a particular scaling rate, and no AWS documentation was consulted for this case study.

## Resolution

- AWS manually raised Transit Gateway capacity; the change finished rolling out across all Availability Zones by 10:40am and the network returned to normal [@slack-outage].
- Slack disabled the web-tier downscaling during the incident, cleared broken instances, and repaired provision-service, which was back by around 8:15am [@slack-outage].
- Load balancer panic mode, retries and circuit breaking kept requests flowing while hosts were missing or failing health checks [@slack-outage].

## Lessons from the source

Slack's stated follow-ups [@slack-outage]:

- Request a preemptive upscaling of the Transit Gateways at the end of the next holiday season. Slack set itself a reminder for this.
- AWS told Slack that it is reviewing the TGW scaling algorithms for large packet-per-second increases.
- Run the dashboard service instances in the same VPC as their database, removing the dependency on the TGWs.
- Load test provision-service regularly. It had been load tested before, but this event exceeded the previous scale-ups.
- Re-evaluate health-checking and autoscaling configurations so they do not overload provision-service again, even during extreme network disruption.

## Applying it

This section is interpretation. It goes beyond what the source states.

- **Managed network components have capacity too, and it may be invisible.** Slack's post describes TGWs as intended to scale transparently, yet one lagged a sudden demand step. Find out how each managed hub, NAT, load balancer or gateway in your path scales, whether it publishes limits, and whether the provider offers a way to request capacity ahead of a known event. Slack's chosen fix was exactly that: a pre-announced upscale request.
- **Predictable seasonality is a capacity-planning input.** A step change that comes from the calendar (post-holiday return, a launch, a sale) is the case where reactive scaling is weakest. The post's cold-cache detail suggests a client-side lever too: first-connection payload size multiplies when everyone reconnects at once. Whether Slack changed its clients is not stated.
- **Check what your autoscaling signal means when the network is the problem.** Here CPU fell when the real bottleneck was waiting. A scaling policy that reads a signal moving the wrong way during a dependency failure can shrink the fleet at the worst moment. Pair compute metrics with a saturation signal such as worker or thread occupancy, as Slack did, and consider holding scale-in during incidents; Slack disabled downscaling manually.
- **The scaler's own dependencies must scale in the same failure.** The provisioning path used the same degraded network and had its own limits (the open files limit and an AWS quota). Load test the recovery tooling at scale-ups larger than you have seen, and cap the rate at which health-driven replacement and autoscaling can ask it for work. The post says Slack will re-evaluate those configurations; the specific mechanism it chose is not given.
- **Maximum group sizes can be consumed by broken instances.** If instances that never become healthy count against a fleet limit, a failed scale-up can block a retry. Whether to count only serving instances is a design choice the source does not discuss.
- **Panic or fail-open modes buy time under correlated health-check failure.** When a shared network fault fails checks on most targets, removing them all leaves nothing. Slack's load balancers' panic mode kept traffic flowing. Check what your own load balancer does when most targets are unhealthy, and bound retries with backoff and circuit breaking so loss does not become a retry storm. See [timeouts and retries](topic:timeouts-retries).
- **Packet loss shows up as latency first.** The source says loss raised latency to the backends, which saturated the web tier. Alert on retransmits, drops and tail latency between tiers, not only on error rate.
- **Keep observability off shared failure paths.** Dashboards that rely on the same cross-VPC hub as production fail together with it. Trace the network path your monitoring and your emergency access need, and keep a fallback such as direct metrics queries, which Slack could still use here, though far less efficiently than its dashboards.
