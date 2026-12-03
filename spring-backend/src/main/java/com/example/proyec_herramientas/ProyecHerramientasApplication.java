package com.example.proyec_herramientas;

import com.example.proyec_herramientas.config.SecurityConfig;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Import;

@SpringBootApplication
@ComponentScan(basePackages = "com.example.proyec_herramientas")
@Import(SecurityConfig.class)
public class ProyecHerramientasApplication {

	public static void main(String[] args) {
		SpringApplication.run(ProyecHerramientasApplication.class, args);
	}

}
