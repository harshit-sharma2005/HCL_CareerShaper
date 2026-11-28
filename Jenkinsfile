// CI/CD pipeline: test + package the Spring Boot backend, build the React frontend,
// then build the backend Docker image. Requires JDK 17, Maven, Node 18+ and Docker on the agent.
pipeline {
  agent any

  stages {
    stage('Backend: test') {
      steps {
        dir('backend') {
          sh 'mvn -B test'
        }
      }
      post {
        always {
          junit 'backend/target/surefire-reports/*.xml'
        }
      }
    }

    stage('Backend: package') {
      steps {
        dir('backend') {
          sh 'mvn -B package -DskipTests'
        }
      }
    }

    stage('Frontend: build') {
      steps {
        dir('frontend') {
          sh 'npm ci'
          sh 'npm run build'
        }
      }
    }

    stage('Docker image') {
      steps {
        sh 'docker build -t rims-backend:${BUILD_NUMBER} backend'
      }
    }
  }

  post {
    success {
      archiveArtifacts artifacts: 'backend/target/*.jar, frontend/dist/**', fingerprint: true
    }
  }
}
