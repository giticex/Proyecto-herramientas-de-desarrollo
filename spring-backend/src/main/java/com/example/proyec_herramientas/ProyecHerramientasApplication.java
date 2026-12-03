package com.example.proyec_herramientas;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;

@SpringBootApplication
@ComponentScan(basePackages = "com.example.proyec_herramientas")
public class ProyecHerramientasApplication {

	public static void main(String[] args) {
		SpringApplication.run(ProyecHerramientasApplication.class, args);
	}

}
