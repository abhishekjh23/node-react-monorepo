pipeline {
    agent {
        label 'wsl'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Environment Check') {
            steps {
                bat '''
                    wsl.exe -d Ubuntu-24.04 -u abhishekjh23 -- env HOME=/home/abhishekjh23 PATH=/home/abhishekjh23/.local/share/fnm/node-versions/v22.23.5/installation/bin:/usr/local/bin:/usr/bin:/bin bash -c "node --version && pnpm --version && docker version"
                '''
            }
        }

        stage('Install Dependencies') {
            steps {
                bat '''
                    wsl.exe -d Ubuntu-24.04 -u abhishekjh23 -- env HOME=/home/abhishekjh23 PATH=/home/abhishekjh23/.local/share/fnm/node-versions/v22.23.5/installation/bin:/usr/local/bin:/usr/bin:/bin bash -c "cd /mnt/c/JenkinsAgent/workspace/BingeBox-CI-CD && pnpm install --frozen-lockfile"
                '''
            }
        }

        stage('Type Check') {
            steps {
                bat '''
                    wsl.exe -d Ubuntu-24.04 -u abhishekjh23 -- env HOME=/home/abhishekjh23 PATH=/home/abhishekjh23/.local/share/fnm/node-versions/v22.23.5/installation/bin:/usr/local/bin:/usr/bin:/bin bash -c "cd /mnt/c/JenkinsAgent/workspace/BingeBox-CI-CD && pnpm typecheck"
                '''
            }
        }

        stage('Run Tests') {
            steps {
                bat '''
                    wsl.exe -d Ubuntu-24.04 -u abhishekjh23 -- env HOME=/home/abhishekjh23 PATH=/home/abhishekjh23/.local/share/fnm/node-versions/v22.23.5/installation/bin:/usr/local/bin:/usr/bin:/bin bash -c "cd /mnt/c/JenkinsAgent/workspace/BingeBox-CI-CD && pnpm test"
                '''
            }
        }

        stage('Backend Build') {
            steps {
                bat '''
                    wsl.exe -d Ubuntu-24.04 -u abhishekjh23 -- env HOME=/home/abhishekjh23 PATH=/home/abhishekjh23/.local/share/fnm/node-versions/v22.23.5/installation/bin:/usr/local/bin:/usr/bin:/bin bash -c "cd /mnt/c/JenkinsAgent/workspace/BingeBox-CI-CD && pnpm --filter @app/backend build"
                '''
            }
        }
        stage('Docker Image Build') {
            steps {
                bat '''
                    wsl.exe -d Ubuntu-24.04 -u abhishekjh23 -- env HOME=/home/abhishekjh23 PATH=/home/abhishekjh23/.local/share/fnm/node-versions/v22.23.5/installation/bin:/usr/local/bin:/usr/bin:/bin bash -c "cd /mnt/c/JenkinsAgent/workspace/BingeBox-CI-CD && docker build -f backend/Dockerfile -t bingebox-backend:ci . && docker build -f frontend/Dockerfile -t bingebox-frontend:ci ."
                '''
            }
        }
    }
}
