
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
                echo 'Source code is available in the workspace'
            }
        }

        stage('Environment Check') {
            steps {
                bat '''
                    wsl.exe -d Ubuntu-24.04 -u abhishekjh23 -- env HOME=/home/abhishekjh23 PATH=/home/abhishekjh23/.local/share/fnm/node-versions/v22.23.5/installation/bin:/usr/local/bin:/usr/bin:/bin bash -c "node --version && pnpm --version && docker version"
                '''
            }
        }
    }
}

