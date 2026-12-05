---
domain: networking
type: case-study
title: "AWS us-east-1, 7 December 2021: a scaling activity, a retry storm and an impaired control plane"
summary: An automated scaling activity made many internal AWS clients surge connections at the devices linking AWS's internal and main networks; retries kept the devices congested, impairing monitoring, internal DNS and control-plane APIs for about seven hours.
topics: [timeouts-retries, connection-management]
organization: Amazon Web Services
kind: incident
event_date: 2021-12-07
updated: 2026-12-04
references:
  - id: aws-summary
    title: "Summary of the AWS Service Event in the Northern Virginia (US-EAST-1) Region"
    url: https://aws.amazon.com/message/12721/
    org: Amazon Web Services
    published: 2021-12-10
    accessed: 2026-12-04
    kind: engineering
    anchors:
      - quote: "an automated activity to scale capacity of one of the AWS services hosted in the main AWS network triggered an unexpected behavior from a large number of clients"
        supports: The trigger was an automated scaling activity that made many internal-network clients behave unexpectedly.
      - quote: "These delays increased latency and errors for services communicating between these networks, resulting in even more connection attempts and retries."
        supports: Delays produced errors and retries, which added load and kept the connecting devices congested.
      - quote: "well tested request back-off behaviors that are designed to allow our systems to recover from these sorts of congestion events, but, a latent issue prevented these clients"
        supports: AWS says its clients had back-off behaviour, but a latent issue stopped them from backing off adequately.
      - quote: "the teams focused on moving the internal DNS traffic away from the congested network paths. At 9:28 AM PST, the team completed this work and DNS resolution errors fully recovered."
        supports: Moving internal DNS traffic off the congested paths fixed DNS errors at 9:28 AM PST.
      - quote: "but did not fully resolve the AWS service impact or eliminate the congestion"
        supports: The DNS move did not fully resolve the service impact or eliminate the congestion.
      - quote: "continued applying the remediation actions described above, congestion significantly improved by 1:34 PM PST, and all network devices fully recovered by 2:22 PM PST"
        supports: Congestion eased by 1:34 PM PST and the devices recovered by 2:22 PM PST.
      - quote: "the EC2 APIs that customers use to launch new instances or to describe their current instances experienced increased error rates and latencies starting at 7:33 AM PST"
        supports: Customer-facing EC2 control-plane APIs degraded from 7:33 AM PST.
      - quote: "while running EC2 instances were unaffected by this event, the EC2 APIs that customers use to launch new instances"
        supports: Running EC2 instances were unaffected while the EC2 launch and describe APIs degraded.
---

This case study rests on one source: AWS's own post-event summary, dated 10 December 2021 [@aws-summary]. Everything outside "Applying it" is taken from that page. Where it goes beyond the page, the text says so. All times are PST, as AWS gives them.

## Context

AWS describes two networks. Most AWS services, and all customer applications, run in the main AWS network. A separate internal network hosts foundational services: monitoring, internal DNS, authorization services and parts of the EC2 control plane [@aws-summary].

The two networks are joined by multiple geographically isolated networking devices, and AWS says it scales the capacity of the internal network significantly to keep this connection highly available. These devices provide additional routing and network address translation so services can talk across the boundary [@aws-summary].

## What happened

Times are from the source [@aws-summary].

| Time (PST) | Event |
|---|---|
| 7:30 AM | An automated scaling activity for one service in the main network triggers unexpected behaviour from a large number of clients in the internal network |
| 7:33 AM | EC2 APIs show higher error rates and latency; support case creation is impaired (until 2:25 PM) |
| 7:30 AM to 2:30 PM | Route 53 APIs impaired |
| 8:22 AM | AWS is successfully updating the Service Health Dashboard |
| 9:28 AM | Internal DNS traffic moved off the congested paths; DNS errors fully recover |
| 12:35 PM | Operators disable EventBridge event delivery to cut load (re-enabled 2:35 PM) |
| 1:15 PM | EC2 API errors and latency begin to improve, except new instance launches |
| 1:34 PM | Congestion significantly improved |
| 2:22 PM | All networking devices fully recovered; console access restored |
| 2:40 PM | New EC2 instance launches recovered |
| 4:28 PM | STS fully recovered |
| 4:37 PM | API Gateway largely recovered |
| 4:41 PM | Amazon Connect resumes normal operation |
| 6:40 PM | EventBridge delivery latency returns to normal after processing its backlog |

From first trigger to full device recovery is about seven hours; some services took longer to drain backlogs.

## System behavior

### Surge, delay, retry

The summary describes a feedback loop in three steps. The scaling activity caused a large surge of connection activity that overwhelmed the devices between the networks. That caused communication delays, which raised latency and errors for services crossing the boundary. The errors produced yet more connection attempts and retries, leading to persistent congestion [@aws-summary]. In the terms of this guide, the boundary devices were a shared resource whose load was driven partly by clients' own [retry behaviour](topic:timeouts-retries) and [connection](topic:connection-management) attempts. The page does not give counts of clients, connections or retries.

### The tools needed to fix it were affected

The congestion immediately cut the availability of real-time monitoring data, which impaired operators' ability to find the source. They relied on logs and first saw elevated internal DNS errors [@aws-summary]. AWS lists several reasons remediation was slow: impaired monitoring, impaired internal deployment systems (which run in the internal network), and a wish to be deliberate so as not to disturb workloads that were still working [@aws-summary].

The Service Health Dashboard tooling also could not fail over to the standby region properly because of the congestion, and the support contact center, which relies on the internal network, had its ability to create support cases impacted from 7:33 AM to 2:25 PM [@aws-summary].

### Control-plane APIs hit; running workloads on the main network largely unaffected

AWS states that customer workloads were not directly affected, and that the main network was not affected. The impact came through services that depend on the internal network [@aws-summary]. Examples it gives:

- Running EC2 instances were unaffected, but the APIs to launch or describe instances degraded [@aws-summary]. AWS says RDS, EMR and Workspaces customers would not have been able to create new resources because new EC2 instances could not be launched [@aws-summary].
- Existing Elastic Load Balancers stayed healthy, but ELB API problems lengthened provisioning of new load balancers and delayed registering instances with existing ones [@aws-summary].
- Route 53 changes were blocked, while existing records and DNS answers were not affected [@aws-summary].
- Console logins failed. STS had elevated latency for OIDC credentials, which caused login failures in services such as Redshift [@aws-summary].
- S3 and DynamoDB were not impacted, but access to them through VPC endpoints was impaired [@aws-summary].
- Lambda ran normally, but API Gateway servers that could not reach the internal network eventually needed replacing. AWS says the automated recycling process could not do this until EC2 APIs began recovering. API Gateway began recovering at 1:35 PM and largely recovered by 4:37 PM, with low levels of errors and throttling for several hours afterwards. Amazon Connect, which uses API Gateway, was affected through it [@aws-summary].
- Containers (Fargate, ECS, EKS): running tasks continued, but a terminated or failed task could not be restarted while the EC2 control plane was impaired. Afterwards Fargate faced a backlog of starts, with elevated errors and capacity errors, some for "4 vCPU" task sizes for several hours [@aws-summary].
- CloudWatch monitoring was delayed throughout, so customers found it hard to understand their own impact, and a small amount of data was not captured [@aws-summary].

## Root cause

AWS's account has a trigger and an amplifier [@aws-summary].

1. **Trigger:** an automated activity to scale capacity of a service in the main network led a large number of internal-network clients to behave unexpectedly, creating a connection surge that overwhelmed the cross-network devices.
2. **Amplifier:** the resulting delays and errors produced more connection attempts and retries, sustaining the congestion.
3. **Failed safeguard:** AWS says its networking clients have well-tested back-off behaviour designed for this kind of congestion, but a latent issue stopped them from backing off adequately. The code path had been in production for many years, and the scaling activity triggered a previously unobserved behaviour.

The summary does not say what the unexpected client behaviour was, which service was being scaled, or what the latent back-off defect was. It also gives no numbers for the load. Anything further would be inference.

## Resolution

Per the summary [@aws-summary]:

- Operators moved internal DNS traffic off the congested network paths, finished at 9:28 AM. This restored DNS and improved several services by reducing load on the devices, but did not fully resolve the service impact or eliminate the congestion.
- They then worked on identifying the top sources of traffic and isolating them to dedicated network devices, disabling some heavy network-traffic services, and bringing additional networking capacity online. Congestion improved significantly by 1:34 PM and all devices had recovered by 2:22 PM.
- Individual services recovered later as backlogs cleared, as shown in the timeline.

Actions AWS reports to prevent recurrence [@aws-summary]:

- The triggering scaling activities were disabled immediately and will not resume until all remediations are deployed. AWS says its systems are scaled adequately so they are not needed in the near term.
- A fix for the back-off issue was in development, expected to deploy within two weeks of the report.
- Additional network configuration was deployed to protect the networking devices even under a similar congestion event.
- The API Gateway team is working on keeping its servers healthy when the internal network is unavailable and on speeding up server recycling.
- A new Service Health Dashboard version and a support system architecture running actively across multiple regions are planned.

## Lessons from the source

The page has no section titled lessons, so these are the improvements and admissions AWS itself states [@aws-summary]:

- Dependence on the internal network was broad: AWS says the control planes of several services use services hosted there.
- Operations tooling was affected too: AWS says monitoring and internal deployment systems were impaired, and the congestion stopped the Service Health Dashboard tooling from failing over properly, which slowed diagnosis and remediation. AWS says it is working on enhancements to its Support Services, a new Service Health Dashboard and a multi-region support architecture.
- AWS says a back-off path that had been in production for many years behaved in a previously unobserved way when the scaling activity triggered it.
- Communication fell short. A global banner on the Service Health Dashboard made information hard to find for some customers, which AWS says it has since learned.

## Applying it

This section is interpretation, not part of AWS's account.

- **Treat retries as load you create.** AWS's own description is that errors and delays drove more connection attempts, which prolonged the congestion. Bound retries per request, use exponential backoff with jitter, and cap the total retry volume per client, for example with a retry budget. See [timeouts and retries](topic:timeouts-retries). The page does not say which of these AWS's clients lacked.
- **Test back-off under the conditions that need it.** AWS says its back-off was well tested yet failed in production. Exercise it with fault injection that produces sustained failure from the dependency rather than a single error, and check that aggregate request rate falls.
- **Control the connection surge, not only the request rate.** The overload was described as a surge of connection activity. Reconnect storms after a failure or a scale event are worth guarding with connection reuse, bounded pools and slow ramp-up ([connection management](topic:connection-management)). The write-up does not say whether new connections or request retries dominated.
- **Separate the control plane from the data plane in your design.** Running EC2 instances, existing load balancers and existing DNS answers kept working, while launching, registering and changing records did not. Some applications that did not rely on the impaired capabilities saw minimal impact, per AWS; designs that do not need new capacity during an incident are likely to be in that group (inference). Avoid designs where recovery needs those APIs, for example autoscaling or task restarts. The API Gateway recycling and container restart cases show recovery paths that depended on the impaired APIs.
- **Plan for degraded visibility.** Customers also found CloudWatch delayed. Keep monitoring that does not share your main failure domain, rely on logs and client-side metrics, and write runbooks that work without dashboards.
- **Expect a long tail after the fix.** Backlogs of restarts, events and recycled servers kept several services degraded for hours after the network recovered. Stagger recovery work so your own mass restart does not become the next surge.
- **Do not assume a cloud region is the failure unit you control.** Some customer applications that did not rely on the affected capabilities saw minimal impact, per AWS. Mapping which of your dependencies are control-plane calls on the critical path is cheap and tells you whether you would have been among them.
