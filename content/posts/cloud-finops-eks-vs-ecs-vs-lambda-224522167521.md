---
title: "[Cloud] FinOps EKS vs ECS vs Lambda"
description: "[Cloud] FinOps EKS vs ECS vs Lambda — #EKS #ECS #FinOps 1. 해결해야하는 문제 초기 MSA서비스를 운영하고 구축하려고 한다. 이 때 ..."
slug: "cloud-finops-eks-vs-ecs-vs-lambda-224522167521"
topic: "devops"
tutorial: "devops-foundations"
order: 9000
tags: ["EKS","ECS","FinOps"]
author: "공부기록"
publishedAt: "2026-12-18T22:46:06+09:00"
updatedAt: "2026-12-18T22:46:06+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/224522167521"
sourceId: "224522167521"
sourceCategory: "DevOps/cloudOps"
sourcePlatform: "naver-blog"
sourceVisibility: "public"
---

#EKS #ECS #FinOps

## 1. 해결해야하는 문제

초기 MSA서비스를 운영하고 구축하려고 한다. 이 때 EKS와 ECS 중 어떤 곳에 서비스를 올려서 운영할지 고민이다.

​

초기 서비스의 경우 사용자가 거의 나오지 않는데 EKS를 사용하면 기본적으로 요금이 많이 발생한다.(서버를 빌려야 하기 때문)

​

반면, ECS의 경우에 사용법이 아직 미숙해서 초기 구축에 공부 시간이 많이 발생하기도 하고 실제로 요금을 줄일 수 있을지는 잘 모른다.

​

**현재 서비스 상황**

- Spring Boot MSA 서비스
- 대부분의 로직이 CRUD로 구성됨

## 2. EKS

### 2.1 EKS에서 요금은 어디서 발생하는가?

EKS는 트래픽이 0인 유후(Idle) 상태에서도 기본 인프라를 유지하기 위한 고정 비용과 부수적인 네트워크, 스토리지 비용이 24시간 발생하기 때문에 초기 서비스에서 요금이 많이 발생한다.

​

- 클러스터 **제어 플레인 고정비용**
  - EKS 클러스터 생성하는 순간 Pod없이도 시간당 $0.1 달러의 관리 비용이 청구된다.
  - 버전 패치 방치시에 6배의 요금 폭탄이 들어간다고 한다.
- 오버프로비저닝 되는 **워커 노드(EC2)** 비용
  - 실제 컨테이너가 돌아가는 공간인 EC2 비용(Fargate)을 별도로 청구해야한다.
  - 특히 내가 띄울 서비스는 Spring Boot MSA 서비스인데, 파드당 최소 512BM-1GB의 메모리가 필요하다. 여기에 쿠버네티스 시스템 파드(CoreDNS, kube-proxy, CNI 등)가 차지하는 지원까지 합치면 최소 t3.medium(2vCPU, 4GB RAM) 2-3대 또는 t3.large(2 vCPU, 8GB RAM) 2대 이상이 상시 가동되어야한다.
    - 사용자가 없더라도 인스턴스를 끄지 않는 한 월 비용이 고정으로 나간다.
- **네트워크** 비용
  - NAT Gateway: private subnet 파드가 외부 API 호출이나 ECR에서 이미지를 당겨올때 비용이 발생한다.
  - ALB: Ingress를 통한 외부 트래픽을 내부 서비스로 라우팅하기 위해 생성되는 로드밸런서 (LCU 트래픽 비용 별도)
  - 고가용성을 위해 2개 이상의 AZ에 노드를 분산 배치하는 경우, 서로다른 AZ의 파드, DB간 통신 시 GB당 $0.01-$0.02 과금
  - 퍼블릭 IPv4 주소: LB에 할당된 공인 IP 당 시간당 $0.005 비용 ㅂ부과
- **스토리지** 및 **모니터링**
  - EBS 볼륨: 각 워커 노드 루트 볼류과 영구 볼륨에 매월 과금
  - CloudWatch Container Insight: EKS 파드 노드 메트릭과 애플리케이션 로그를 실시간 수집하기 시작하몀ㄴ, 커스텀 메트릭 수와 로그 수집량 때문에 소규모 클러스터라도 비용발생

​

## 3. ECS

ECS는 AWS가 자체적으로 개발한 완전 관리형 컨테이너 오케스트레이션 서비스이다. ECS로 전환하는 경우는 쿠버네티스의 복잡한 생태계가 과도한 엔지니어링으로 작용하거나 유지, 운영 부담을 줄이고 싶을 때 보통 이뤄진다.

​

### 3.1. ECS의 핵심 개념과 작동 방식

ECS는 Docker 컨테이너를 배포, 관리, 확장하는 도구이다. 쿠버네티스와 개념이 1:1로 대응되지만, 훨씬 단순하다.

- **Task Definition(작업 정의):** 쿠버네티스의 Deployment/Pod 명세(YAML)와 같다. 사용할 Docker이미지, CPU/메모리 사양, 환경변수, 포트 매핑 등을 JSON으로 정의한다.
- **Task(작업)**: 쿠버네티스의 Pod에 해당한다. Task Definiton을 바탕으로 실제 실행되는 컨테이너 인스턴스 단위이다.
- **Service(서비스)**: 지정된 개수의 Task가 항상 떠 있도록 유지하고, 장애 시 재시작하며, 로드밸런서 (ALB)와 연결해주는 역할이다.
- 실행 유형 (Launch Type)
  - EC2: 사용자가 직접 EC2 서버를 띄우고 그 위에 컨테이너를 올림
  - AWS Fargate: 서버(EC2)를 관리할 필요없이, 필요한 **CPU 와 메모리만 지정**하면 **AWS가 알아서 컨테이너를 실행해 주는 서버리스 컨테이너 방식**이다.

​

### 3.2. EKS to ECS

EKS에서 ECS로 변경할 때는 다음 상황이다.

- **소규모 개발/운영 팀(또는 1인 개발)**: 쿠버네티스 전문 전담 인력이 없어 클러스터 업그레이드, CNI 네트워크 트러블 슈팅, Helm 차트 관리에 개발 시간을 빼앗기는 경우
- **트래픽 변동이 크고 인프라 관리가 불필요한 초기-성장기**: 서버 스펙을 고민하지 않고 컨테이너 단위 Auto Scaling만 빠르게 붙이고 싶은 경우
- **AWS 생태계에 강하게 결합된 환경**: 멀티 클라우드에 이전할 계획이 없고, IAM, ALB, CloudWatch, Secrets Manager 등 AWS 기본 서비스만 사용하는 경우

​

#### 3.2.1. 얻는 이득

| **구분** | **전환 시 얻는 이득 (ECS 장점)** | **포기해야 하는 부분 (트레이드오프)** |
| --- | --- | --- |
| **비용 절감** | **컨트롤 플레인 무료($0):** EKS의 월 약 $73 관리비와 버전 연장 지원비($438/월) 폭탄이 아예 없습니다. | EC2 스팟(Spot) 인스턴스 등 극단적인 노드 단위 비용 최적화 유연성은 EKS가 약간 더 높습니다. |
| **운영 난이도** | **업그레이드 스트레스 제로:** 쿠버네티스 버전 업그레이드나 워커 노드 AMI 패치 작업이 필요 없습니다(Fargate 기준). | 쿠버네티스 특유의 세밀한 네트워크 제어(Istio 서비스 메시 등)는 구현하기 어렵습니다. |
| **리소스 효율** | **시스템 오버헤드 없음:** 노드의 메모리를 갉아먹던 CoreDNS, kube-proxy 같은 시스템 파드가 없어 순수 앱 컨테이너만 실행됩니다. | 오픈소스 생태계(ArgoCD, Prometheus 등)의 표준 도구를 그대로 쓰기 어렵고 AWS 도구에 의존하게 됩니다. |
| **AWS 네이티브 연동** | **IAM 권한 부여가 직관적:** Task 단위로 IAM Role을 바로 붙일 수 있어 설정이 매우 간단합니다. | 다른 클라우드(On-premise, GCP 등)로 이식성이 떨어집니다(Vendor Lock-in). |

​

## 4. 초기 서비스에 고려할 Lambda

초기 서비스라면 유후 비용이 $0인 AWS Lambda로 시작해, 트래픽 증가시 관리 부담과 클러스터 고정비가 없는 AWS ECS Fargate로 전환하고, 대규모 확장 단계에서 AWS EKS 로 넘어가는게 좋다고 한다.

​

### 4.1. Lambda를 사용하는 경우 Spring에 생기는 변화

Spring Boot를 실행하면 내부 Tomcat 웹 서버가 24시간 켜져있다. 이 톰캣은 외부 http 요청이 들어오면 자바 객체로 변환해서 @RestController 메서드를 호출하여 컨트롤러로 데이터를 전달한다.

​

대신 Lambda를 사용하게 되면, Lambda는 24시간 켜져있는게 아니라 요청이 올 때 잠깐 깨어나서 함수 하나 실행하고 꺼지는 환경이다. 그래서 초기 유후 시간에 비용을 줄이기 위해서 API gateway와 Adapter가 톰캣 역할을 대신한다.

​

1. **API Gateway**: 사용자의 HTTP 요청을 가장 먼저 받아서, 이를 Json 형태의 이벤트 데이터로 포장하여 Lambda에 전달한다.

2. **Lambda 어댑터**: AWS Serverless Java Container 같은 라이브러리가 톰캣 대신 들어간다. 이 어댑터는 API Gateway가 던져준 JSON 데이터를 받아서, 마치 톰캣이 받은 것처럼 가짜 HTTP 요청 객체로 변환하여 Spring Boot로 넘겨준다.

3. 그럼 Tomcat 부분은 원래 Spring boot에서도 신경쓰지 않았으니 Controller -> service -> repository 흐름이 그대로 유지된다.

​

​

### 4.2. Spring boot앞단에 Lambda 붙이기

복잡한 코드를 크게 추가할 필요없고 AWS Lambda가 처음 시작할 때 호출할 진입점 역할을 하는 아주 짧은 핸들러 클래스를 1개 새로 추가한다. build.gradle 의존성을 수정하면된다.

​

기존의 ReviewMatchApplication.java는 그대로 두고, API Gateway의 요청을 Spring Boot로 토스해 주는 StreamLambdaHandler.java 파일을 추가한다.

```javascript
                                    public class StreamLambdaHandler implements RequestStreamHandler {
    private static SpringBootLambdaContainerHandler<AwsProxyRequest, AwsProxyResponse> handler;

    static {
        try {
            handler = SpringBootLambdaContainerHandler.getAwsProxyHandler(ReviewMatchApplication)
        } catch (ContainerInitializationException e) {
            throw new RuntimeException("Spring Boot 초기화 실패", e);
        }
    }

   @Override
    public void handleRequest(InputStream inputStream, OutputStream outputStream, Context context) throws IOException {
        // API Gateway가 보낸 JSON 요청을 Spring Boot로 그대로 넘겨줌
        handler.proxyStream(inputStream, outputStream, context);
    }
}

```

- AWS 콘솔에서 Lambda 생성시 핸들러 경로로 이 클래스 (com.reviewmatch.StreamLabdaHandler::handleRequest)만 지정해주면 된다.

​

build 설정에는 톰캣 빼고 어댑터를 넣는다.

```javascript
                                    dependencies {
    // 1. 기존 web 의존성에서 내장 톰캣만 제외
    implementation('org.springframework.boot:spring-boot-starter-web') {
        exclude group: 'org.springframework.boot', module: 'spring-boot-starter-tomcat'
    }

    // 2. 톰캣 대신 요청을 받아줄 AWS Lambda 어댑터 추가
    implementation 'com.amazonaws.serverless:aws-serverless-java-container-springboot3:2.0.0'

    // 나머지 JPA, Security, QueryDSL 등 기존 의존성은 그대로 유지
}

```

​

## 5. 결론

실제 쿠버네티스를 쓸정도의 규모를 1인 개발 프로젝트로 하기에는 어렵다. 그래서 기존에 실습한 정도로 만족한다.

​

실제 프로덕션에 코드를 올릴거라서 비용을 무시할 수 없다. 그래서 Lambda 기반으로 먼저 실행하고 ECS 정도 까지 확장은 가능할 것 같다. 그 외에는 어렵지 않을까 생각된다.

​

**트레이드 오프**

- 초기 운영 비용을 최소하 하였으나, 실제 lambda로 서비스 운영 비용이 증가하게되었다.
- 하지만 이 역시 초기 스타트업 환경에서 발생하는 여러가지 문제들을 겪을 수 있을 것 같고, 해결하는 여러가지 방법들을 경험할 수 있을 것이라 생각된다.

[네이버 원문 보기](<https://blog.naver.com/jword_/224522167521>)
